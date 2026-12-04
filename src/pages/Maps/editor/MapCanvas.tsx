import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import 'ol/ol.css';
import OlMap from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import HeatmapLayer from 'ol/layer/Heatmap';
import VectorSource from 'ol/source/Vector';
import XYZ from 'ol/source/XYZ';
import GeoJSONFormat from 'ol/format/GeoJSON';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import LineString from 'ol/geom/LineString';
import { Circle as CircleStyle, Fill, RegularShape, Stroke, Style } from 'ol/style';
import Overlay from 'ol/Overlay';
import Draw from 'ol/interaction/Draw';
import Modify from 'ol/interaction/Modify';
import Snap from 'ol/interaction/Snap';
import { fromLonLat, toLonLat } from 'ol/proj';
import type { FeatureLike } from 'ol/Feature.js';
import type Layer from 'ol/layer/Layer';
import type {
  HeatmapConfig,
  MapNetworkEdge,
  MapRoadEdge,
  MapRoadNode,
  MapRouteDraft,
  MapStopConnection,
  MapStopListItem,
  MapVirtualEdge,
  ZonesGeoJSON,
} from '../../../services/types/maps.types';
import type { ConnectionLine, MapTool, RouteDraft } from '../../../hooks/useMapEditor';
import type { LayerVisibility } from './LayerToggles';
import { mapsApi } from '../../../services/api/mapsApi';
import {
  aggregateGrid,
  HEAT_GRADIENTS,
  normalizeValue,
  variableValue,
} from './heatVariables';

const BOGOTA_CENTER = fromLonLat([-74.0817, 4.6097]);
const OSM_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ESRI_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

/** Handle mínimo que SavedViewsPanel necesita (getCenter/getZoom/setView). */
export interface EditorMapHandle {
  getCenter(): { lat: number; lon: number };
  getZoom(): number;
  setView(center: { lat: number; lon: number }, zoom?: number): void;
}

interface MapCanvasProps {
  stops: MapStopListItem[];
  heatmapConfig: HeatmapConfig | null;
  selectedStopId: number | null;
  connectFirstId: number | null;
  connection: ConnectionLine | null;
  routeDraft: RouteDraft | null;
  zones: ZonesGeoJSON | null;
  routes: MapRouteDraft[];
  virtualEdges: MapVirtualEdge[];
  roadNodes: MapRoadNode[];
  roadEdges: MapRoadEdge[];
  networkEdges: MapNetworkEdge[];
  connections: MapStopConnection[];
  layers: LayerVisibility;
  tool: MapTool;
  mapClickEnabled: boolean;
  onMapClick: (lat: number, lon: number) => void;
  onStopClick: (stop: MapStopListItem) => void;
  onDeleteEdge?: (edge: MapVirtualEdge) => void;
  onDeleteRoute?: (route: MapRouteDraft) => void;
  onRecomputeRoute?: (route: MapRouteDraft) => void;
  onDeleteRoadNode?: (node: MapRoadNode) => void;
  onDeleteRoadEdge?: (edge: MapRoadEdge) => void;
  onCreateConnectionEdge?: (connection: MapStopConnection) => void;
  /** Trazo dibujado en la tool "red" → el backend crea la cadena
   * de nodos/aristas que conserva la forma de la calle. */
  onDrawRoadPath?: (coords: [number, number][]) => void;
  /** Arrastre de un nodo vial con la herramienta Modify de OL. */
  onRoadNodeMoved?: (node: MapRoadNode, lat: number, lon: number) => void;
  /** Viewport actual (sw_lat,sw_lon,ne_lat,ne_lon) tras cada moveend —
   * la página lo usa para pedir la malla vial solo de lo visible. */
  onViewportChange?: (bbox: string) => void;
  mapRef?: MutableRefObject<EditorMapHandle | null>;
}

const STRATUM_COLORS = [
  '#2f9e44', '#66a80f', '#e67700', '#d9480f', '#c2255c', '#862e9c',
];
const ROUTE_COLORS = [
  '#e64980', '#ae3ec9', '#7048e8', '#4263eb', '#0ca678',
  '#f08c00', '#e8590c', '#495057',
];

/** OL v10 ya no acepta `opacity` en Fill/Stroke — el alfa va en el color. */
const withAlpha = (hex: string, alpha: number): string => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
};

const zoneColorFor = (stratumMean: number | null): string => {
  if (stratumMean == null) return '#1971c2';
  const idx = Math.max(0, Math.min(6, Math.round(stratumMean) - 1));
  return STRATUM_COLORS[idx];
};

// Stroke de OL v10 no tiene `opacity`: el alfa va en el color.
const lineStyle = (
  color: string,
  width: number,
  dash?: number[]
): Style =>
  new Style({ stroke: new Stroke({ color, width, lineDash: dash }) });

const MAX_RADIUS = 14;
const MIN_RADIUS = 4;
const radiusFor = (demand: number, maxDemand: number): number => {
  if (maxDemand <= 0) return MIN_RADIUS;
  return MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * Math.sqrt(demand / maxDemand);
};

const lineBetween = (aLon: number, aLat: number, bLon: number, bLat: number) =>
  new LineString([fromLonLat([aLon, aLat]), fromLonLat([bLon, bLat])]);

const lineThrough = (coords: [number, number][]) =>
  new LineString(coords.map(([lon, lat]) => fromLonLat([lon, lat])));

interface CanvasRefs {
  map: OlMap | null;
  osmLayer: TileLayer<XYZ> | null;
  esriLayer: TileLayer<XYZ> | null;
  streetsSrc: VectorSource;
  streetsLayer: VectorLayer;
  zonesSrc: VectorSource;
  zonesLayer: VectorLayer;
  heatSrc: VectorSource;
  heatLayer: HeatmapLayer;
  connSrc: VectorSource;
  connLayer: VectorLayer;
  netSrc: VectorSource;
  netLayer: VectorLayer;
  routesSrc: VectorSource;
  routesLayer: VectorLayer;
  virtSrc: VectorSource;
  virtLayer: VectorLayer;
  roadEdgeSrc: VectorSource;
  roadEdgeLayer: VectorLayer;
  roadNodeSrc: VectorSource;
  roadNodeLayer: VectorLayer;
  stopsSrc: VectorSource;
  stopsLayer: VectorLayer;
  snapSrc: VectorSource;
  overlaySrc: VectorSource;
  overlayLayer: VectorLayer;
  drawSrc: VectorSource;
  drawLayer: VectorLayer;
  popupEl: HTMLElement | null;
  tooltipEl: HTMLElement | null;
  popup: Overlay | null;
  tooltip: Overlay | null;
  draw?: Draw;
  modify?: Modify;
  snap?: Snap;
  streetsCache: Map<string, Feature[]>;
  fitDone: boolean;
}

// ``updateWhileInteracting``: los vectores se re-renderizan durante el
// paneo/zoom en vez de aparecer de golpe al terminar el gesto — la
// diferencia de fluidez es enorme. Solo en capas moderadas: la malla
// vial (~11k aristas) y el heatmap quedan con el default (false).
const interactiveVector = () =>
  new VectorLayer({ updateWhileInteracting: true });

const createRefs = (): CanvasRefs => ({
  map: null,
  osmLayer: null,
  esriLayer: null,
  streetsSrc: new VectorSource(),
  streetsLayer: interactiveVector(),
  zonesSrc: new VectorSource(),
  zonesLayer: interactiveVector(),
  heatSrc: new VectorSource(),
  heatLayer: new HeatmapLayer(),
  connSrc: new VectorSource(),
  connLayer: interactiveVector(),
  netSrc: new VectorSource(),
  netLayer: interactiveVector(),
  routesSrc: new VectorSource(),
  routesLayer: interactiveVector(),
  virtSrc: new VectorSource(),
  virtLayer: interactiveVector(),
  roadEdgeSrc: new VectorSource(),
  roadEdgeLayer: new VectorLayer(),
  roadNodeSrc: new VectorSource(),
  roadNodeLayer: new VectorLayer(),
  stopsSrc: new VectorSource(),
  stopsLayer: interactiveVector(),
  snapSrc: new VectorSource(),
  overlaySrc: new VectorSource(),
  overlayLayer: interactiveVector(),
  drawSrc: new VectorSource(),
  drawLayer: interactiveVector(),
  popupEl: null,
  tooltipEl: null,
  popup: null,
  tooltip: null,
  streetsCache: new Map(),
  fitDone: false,
});

/**
 * Canvas OpenLayers del editor (§9 rework): renderer canvas de OL,
 * Draw/Snap/Modify nativos para la malla vial, Heatmap layer built-in
 * y la malla de calles reales servida por viewport.
 */
const MapCanvas = ({
  stops,
  heatmapConfig,
  selectedStopId,
  connectFirstId,
  connection,
  routeDraft,
  zones,
  routes,
  virtualEdges,
  roadNodes,
  roadEdges,
  networkEdges,
  connections,
  layers,
  tool,
  mapClickEnabled,
  onMapClick,
  onStopClick,
  onDeleteEdge,
  onDeleteRoute,
  onRecomputeRoute,
  onDeleteRoadNode,
  onDeleteRoadEdge,
  onCreateConnectionEdge,
  onDrawRoadPath,
  onRoadNodeMoved,
  onViewportChange,
  mapRef,
}: MapCanvasProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const refs = useRef<CanvasRefs>(createRefs());
  // Zoom actual para el LOD de la malla vial: a vista de ciudad son
  // ~90k aristas — solo se dibujan al acercar o en tool "red".
  const [viewZoom, setViewZoom] = useState(12);
  // Handlers/props siempre frescos para las closures imperativas de OL —
  // se actualiza en efecto (los refs no se escriben durante render).
  const live = useRef({
    onMapClick, onStopClick, onDeleteEdge, onDeleteRoute, onRecomputeRoute,
    onDeleteRoadNode, onDeleteRoadEdge, onCreateConnectionEdge,
    onDrawRoadPath, onRoadNodeMoved, onViewportChange, mapClickEnabled, tool,
    selectedStopId, connectFirstId, layers,
  });
  useEffect(() => {
    live.current = {
      onMapClick, onStopClick, onDeleteEdge, onDeleteRoute, onRecomputeRoute,
      onDeleteRoadNode, onDeleteRoadEdge, onCreateConnectionEdge,
      onDrawRoadPath, onRoadNodeMoved, onViewportChange, mapClickEnabled, tool,
      selectedStopId, connectFirstId, layers,
    };
  });

  // ── Init del mapa (una sola vez) ─────────────────────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const r = refs.current;

    const popupEl = document.createElement('div');
    popupEl.className = 'map-ol-popup map-glass';
    popupEl.style.cssText =
      'display:none;position:absolute;z-index:10;min-width:170px;' +
      'font-size:12px;padding:8px 10px;border-radius:8px;';
    const tooltipEl = document.createElement('div');
    tooltipEl.className = 'map-ol-tooltip map-glass';
    tooltipEl.style.cssText =
      'display:none;position:absolute;z-index:9;pointer-events:none;' +
      'font-size:11px;padding:2px 8px;border-radius:10px;white-space:nowrap;';
    el.appendChild(popupEl);
    el.appendChild(tooltipEl);
    r.popupEl = popupEl;
    r.tooltipEl = tooltipEl;

    const popup = new Overlay({
      element: popupEl, positioning: 'bottom-center', offset: [0, -12],
      stopEvent: true, autoPan: true,
    });
    const tooltip = new Overlay({
      element: tooltipEl, positioning: 'bottom-center', offset: [0, -8],
      stopEvent: false,
    });
    r.popup = popup;
    r.tooltip = tooltip;

    const geojson = new GeoJSONFormat();

    const hidePopup = () => {
      popupEl.style.display = 'none';
      popup.setPosition(undefined);
      tooltipEl.style.display = 'none';
    };
    const showPopup = (coord3857: number[], build: (el: HTMLElement) => void) => {
      popupEl.innerHTML = '';
      build(popupEl);
      popupEl.style.display = 'block';
      popup.setPosition(coord3857);
    };
    const popupButton = (
      parent: HTMLElement,
      label: string,
      danger: boolean,
      onClick: () => void
    ) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.style.cssText =
        'margin-top:6px;margin-right:6px;padding:3px 10px;font-size:12px;' +
        `border:1px solid ${danger ? '#c92a2a' : '#868e96'};border-radius:4px;` +
        'background:transparent;cursor:pointer;' +
        (danger ? 'color:#c92a2a;' : '');
      btn.onclick = () => {
        hidePopup();
        onClick();
      };
      parent.appendChild(btn);
    };
    const popupInfo = (rows: [string, string][]) => (host: HTMLElement) => {
      rows.forEach(([k, v], i) => {
        const div = document.createElement('div');
        if (i === 0) {
          const strong = document.createElement('strong');
          strong.textContent = v;
          div.appendChild(strong);
        } else {
          div.textContent = `${k}: ${v}`;
        }
        host.appendChild(div);
      });
      const close = document.createElement('button');
      close.type = 'button';
      close.textContent = '✕';
      close.style.cssText =
        'position:absolute;top:2px;right:4px;border:none;background:none;' +
        'cursor:pointer;font-size:11px;color:#868e96';
      close.onclick = hidePopup;
      host.appendChild(close);
      host.style.position = 'relative';
    };

    // ── Calles reales por viewport ──
    const loadStreets = async () => {
      const map = r.map;
      if (!map) return;
      if (!live.current.layers.streets) {
        r.streetsSrc.clear();
        return;
      }
      if ((map.getView().getZoom() ?? 0) < 9) {
        r.streetsSrc.clear();
        return;
      }
      const extent = map.getView().calculateExtent(map.getSize());
      const sw = toLonLat([extent[0], extent[1]]);
      const ne = toLonLat([extent[2], extent[3]]);
      const bbox = `${sw[1]},${sw[0]},${ne[1]},${ne[0]}`;
      const key = bbox.split(',').map((v) => Number(v).toFixed(3)).join(',');
      const cached = r.streetsCache.get(key);
      if (cached) {
        r.streetsSrc.clear();
        r.streetsSrc.addFeatures(cached);
        return;
      }
      try {
        const gj = await mapsApi.streetsGeoJSON(
          bbox,
          map.getView().getZoom() ?? undefined
        );
        const feats = geojson.readFeatures(gj);
        if (r.streetsCache.size > 40) {
          r.streetsCache.delete(r.streetsCache.keys().next().value!);
        }
        r.streetsCache.set(key, feats);
        const now = map.getView().calculateExtent(map.getSize());
        if (Math.abs(now[0] - extent[0]) < 1 && Math.abs(now[2] - extent[2]) < 1) {
          r.streetsSrc.clear();
          r.streetsSrc.addFeatures(feats);
        }
      } catch {
        // Calles best-effort: el basemap ya da contexto.
      }
    };
    let streetsTimer: ReturnType<typeof setTimeout> | null = null;
    const reportViewport = () => {
      const map = r.map;
      if (!map || !live.current.onViewportChange) return;
      const extent = map.getView().calculateExtent(map.getSize());
      const sw = toLonLat([extent[0], extent[1]]);
      const ne = toLonLat([extent[2], extent[3]]);
      live.current.onViewportChange(
        `${sw[1]},${sw[0]},${ne[1]},${ne[0]}`
      );
    };
    const onMoveEnd = () => {
      if (streetsTimer) clearTimeout(streetsTimer);
      streetsTimer = setTimeout(() => {
        void loadStreets();
        reportViewport();
        setViewZoom(r.map?.getView().getZoom() ?? 12);
      }, 250);
    };

    // ── Estilos de capas ──
    const streetMajor = lineStyle('rgba(73,80,87,0.85)', 2.4);
    const streetMinor = lineStyle('rgba(206,212,218,0.9)', 1.3);
    r.streetsLayer.setStyle((f: FeatureLike) => {
      const kind = String(f.get('kind') ?? '');
      const name = String(f.get('name') ?? '');
      const major =
        /AVENIDA|CARRERA|TRONCAL|AUTOPISTA|DIAGONAL|TRANSVERSAL/i.test(kind) ||
        /AVENIDA|CARRERA|TRONCAL|AUTOPISTA/i.test(name);
      return major ? streetMajor : streetMinor;
    });
    r.zonesLayer.setStyle((f: FeatureLike) => {
      const color = zoneColorFor(
        (f.get('stratum_mean') as number | null) ?? null
      );
      return new Style({
        stroke: new Stroke({ color, width: 1.5 }),
        fill: new Fill({ color: withAlpha(color, 0.15) }),
      });
    });
    r.netLayer.setStyle(lineStyle('rgba(138,164,200,0.5)', 1.2));
    r.connLayer.setStyle(lineStyle('rgba(73,80,87,0.75)', 2, [3, 5]));
    r.virtLayer.setStyle(lineStyle('rgba(250,176,5,0.85)', 3, [4, 6]));
    r.roadEdgeLayer.setStyle(lineStyle('rgba(47,158,68,0.9)', 4));
    r.routesLayer.setStyle((f: FeatureLike) =>
      lineStyle(String(f.get('color')), 4)
    );
    r.overlayLayer.setStyle((f: FeatureLike) => {
      if (f.get('kind') === 'connection') {
        return lineStyle('rgba(25,113,194,0.9)', 4, f.get('dashed') ? [6, 6] : undefined);
      }
      return lineStyle('rgba(47,158,68,0.9)', 3, [2, 6]);
    });
    r.drawLayer.setStyle(lineStyle('rgba(47,158,68,0.9)', 3, [8, 6]));
    r.stopsLayer.setStyle((f: FeatureLike) => {
      const stop = f.get('stop') as MapStopListItem;
      const { selectedStopId: sel, connectFirstId: first } = live.current;
      const isFirst = stop.id === first;
      const isSel = stop.id === sel;
      const active = !!stop.is_active;
      const strokeColor = isFirst
        ? '#2f9e44'
        : isSel
          ? '#fd7e14'
          : active
            ? '#1971c2'
            : '#868e96';
      const fillColor = isFirst
        ? 'rgba(105,219,124,0.9)'
        : active
          ? 'rgba(77,171,247,0.75)'
          : 'rgba(206,212,218,0.4)';
      return new Style({
        image: new CircleStyle({
          radius: Number(f.get('r')),
          stroke: new Stroke({
            color: strokeColor,
            width: isSel || isFirst ? 3 : 1,
          }),
          fill: new Fill({ color: fillColor }),
        }),
      });
    });
    r.roadNodeLayer.setStyle(() =>
      new Style({
        image: new RegularShape({
          points: 4,
          radius: 6,
          rotation: Math.PI / 4,
          fill: new Fill({ color: '#2f9e44' }),
          stroke: new Stroke({ color: '#1b5e20', width: 1.5 }),
        }),
      })
    );

    // ── Hit-test helpers ──
    const hit = (
      layer: VectorLayer,
      pixel: number[],
      tolerance = 6
    ): FeatureLike | null => {
      let found: FeatureLike | null = null;
      r.map?.forEachFeatureAtPixel(
        pixel,
        (f) => {
          if (!found) found = f;
          return true;
        },
        { layerFilter: (l) => l === layer, hitTolerance: tolerance }
      );
      return found;
    };
    // Una sola pasada por todas las capas: antes el click encadenaba
    // hasta 7 forEachFeatureAtPixel (uno por capa) — en mapa vacío los
    // 7 fallaban siempre. Ahora se colecciona el primer hit por capa
    // y se decide por prioridad.
    const hitAll = (pixel: number[], tolerance = 8) => {
      const found = new Map<Layer, FeatureLike>();
      r.map?.forEachFeatureAtPixel(
        pixel,
        (f, layer) => {
          if (!found.has(layer)) found.set(layer, f);
          return true;
        },
        { hitTolerance: tolerance }
      );
      return found;
    };

    // ── Click principal ──
    const onSingleClick = (e: {
      pixel: number[];
      coordinate: number[];
      dragging?: boolean;
    }) => {
      if (live.current.tool === 'road') return; // Draw/Modify manejan el modo red
      hidePopup();
      const hits = hitAll(e.pixel);
      const stopF = hits.get(r.stopsLayer) ?? null;
      if (stopF) {
        live.current.onStopClick(stopF.get('stop') as MapStopListItem);
        return;
      }
      const nodeF = hits.get(r.roadNodeLayer) ?? null;
      if (nodeF) {
        const node = nodeF.get('node') as MapRoadNode;
        showPopup(e.coordinate, (host) => {
          popupInfo([
            ['Nodo vial', node.name || node.node_key],
            ['', `${node.lat.toFixed(5)}, ${node.lon.toFixed(5)}`],
          ])(host);
          if (live.current.onDeleteRoadNode) {
            popupButton(host, 'Eliminar nodo y sus aristas', true, () =>
              live.current.onDeleteRoadNode?.(node)
            );
          }
        });
        return;
      }
      const edgeF = hits.get(r.roadEdgeLayer) ?? null;
      if (edgeF) {
        const edge = edgeF.get('edge') as MapRoadEdge;
        showPopup(e.coordinate, (host) => {
          popupInfo([
            ['Arista vial', `${edge.a_key} ↔ ${edge.b_key}`],
            ['peso', edge.weight_km != null ? `${edge.weight_km.toFixed(2)} km` : '—'],
            ...(edge.name ? [['nombre', edge.name] as [string, string]] : []),
          ])(host);
          if (live.current.onDeleteRoadEdge) {
            popupButton(host, 'Quitar arista vial', true, () =>
              live.current.onDeleteRoadEdge?.(edge)
            );
          }
        });
        return;
      }
      const virtF = hits.get(r.virtLayer) ?? null;
      if (virtF) {
        const edge = virtF.get('edge') as MapVirtualEdge;
        showPopup(e.coordinate, (host) => {
          popupInfo([
            ['Arista virtual', `${edge.stop_key_a} ↔ ${edge.stop_key_b}`],
            ['peso', edge.weight_km != null ? `${edge.weight_km.toFixed(2)} km` : '—'],
          ])(host);
          if (live.current.onDeleteEdge) {
            popupButton(host, 'Quitar arista', true, () =>
              live.current.onDeleteEdge?.(edge)
            );
          }
        });
        return;
      }
      const routeF = hits.get(r.routesLayer) ?? null;
      if (routeF) {
        const route = routeF.get('route') as MapRouteDraft;
        showPopup(e.coordinate, (host) => {
          popupInfo([
            ['Ruta', route.name],
            ['paradas', String(route.stop_keys.length)],
            ...(route.total_distance_km != null
              ? [['distancia', `${route.total_distance_km.toFixed(2)} km`] as [string, string]]
              : []),
          ])(host);
          if (live.current.onRecomputeRoute) {
            popupButton(host, 'Recalcular', false, () =>
              live.current.onRecomputeRoute?.(route)
            );
          }
          if (live.current.onDeleteRoute) {
            popupButton(host, 'Eliminar', true, () =>
              live.current.onDeleteRoute?.(route)
            );
          }
        });
        return;
      }
      const connF = hits.get(r.connLayer) ?? null;
      if (connF) {
        const conn = connF.get('conn') as MapStopConnection;
        showPopup(e.coordinate, (host) => {
          popupInfo([
            ['Conexión', `${conn.stop_key} → nodo ${conn.node_id ?? '—'}`],
            ['distancia', conn.dist_m != null ? `${conn.dist_m.toFixed(0)} m` : '—'],
          ])(host);
          if (live.current.onCreateConnectionEdge) {
            popupButton(host, 'Crear arista virtual al nodo', false, () =>
              live.current.onCreateConnectionEdge?.(conn)
            );
          }
        });
        return;
      }
      if (live.current.mapClickEnabled) {
        const [lon, lat] = toLonLat(e.coordinate);
        live.current.onMapClick(lat, lon);
      }
    };

    // ── Tooltip de zonas al hover ──
    // pointermove dispara a ~120 Hz; el hit-test de polígonos se hace
    // máx. una vez por frame (rAF) — misma respuesta visual, una
    // fracción del costo en CPUs débiles.
    let pointerPending = false;
    let pointerEvt: { pixel: number[]; coordinate: number[] } | null = null;
    const runPointerMove = () => {
      pointerPending = false;
      const e = pointerEvt;
      pointerEvt = null;
      if (!e) return;
      if (!live.current.layers.zones) {
        tooltipEl.style.display = 'none';
        return;
      }
      const f = hit(r.zonesLayer, e.pixel, 3);
      if (!f) {
        tooltipEl.style.display = 'none';
        return;
      }
      const props = f.getProperties() as {
        name?: string; code?: string;
        stratum_mean?: number | null; population?: number | null;
      };
      tooltipEl.textContent =
        `${props.name ?? props.code ?? 'zona'} · estrato ${props.stratum_mean ?? '—'}` +
        (props.population
          ? ` · ${props.population.toLocaleString('es-CO')} hab`
          : '');
      tooltipEl.style.display = 'block';
      tooltip.setPosition(e.coordinate);
    };
    const onPointerMove = (e: { pixel: number[]; coordinate: number[] }) => {
      pointerEvt = e;
      if (pointerPending) return;
      pointerPending = true;
      requestAnimationFrame(runPointerMove);
    };

    // ── Interacciones de la tool "red" ──
    const draw = new Draw({
      source: r.drawSrc,
      type: 'LineString',
      style: lineStyle('rgba(47,158,68,0.9)', 3, [8, 6]),
    });
    draw.on('drawend', (ev) => {
      const geom = ev.feature.getGeometry() as LineString;
      const coords3857 = geom.getCoordinates();
      const ll = coords3857.map((c) => {
        const [lon, lat] = toLonLat(c);
        return [lat, lon] as [number, number];
      });
      r.drawSrc.clear();
      void live.current.onDrawRoadPath?.(ll);
    });
    // Snap de OL v10 acepta una sola fuente: snapSrc replica los
    // puntos de paradas + nodos viales (los Features viven en ambas).
    const snap = new Snap({
      source: r.snapSrc,
      pixelTolerance: 14,
    });
    const modify = new Modify({
      source: r.roadNodeSrc,
      style: new Style({
        image: new RegularShape({
          points: 4, radius: 9, rotation: Math.PI / 4,
          fill: new Fill({ color: '#ffd43b' }),
          stroke: new Stroke({ color: '#f08c00', width: 2 }),
        }),
      }),
    });
    modify.on('modifyend', (ev) => {
      ev.features.forEach((f) => {
        const feat = f as Feature;
        const node = feat.get('node') as MapRoadNode | undefined;
        const geom = feat.getGeometry() as Point | null;
        if (!node || !geom) return;
        const [lon, lat] = toLonLat(geom.getCoordinates());
        void live.current.onRoadNodeMoved?.(node, lat, lon);
      });
    });
    r.draw = draw;
    r.modify = modify;
    r.snap = snap;

    // ── Map ──
    const map = new OlMap({
      target: el,
      layers: [
        // preload en la capa: tiles vecinos listos → menos huecos
        // grises al panear.
        (r.osmLayer = new TileLayer({
          source: new XYZ({
            url: OSM_URL, maxZoom: 19, attributions: '© OpenStreetMap',
          }),
          preload: 2,
        })),
        (r.esriLayer = new TileLayer({
          source: new XYZ({
            url: ESRI_URL, maxZoom: 19,
            attributions:
              'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics',
          }),
          visible: false,
          preload: 2,
        })),
        r.streetsLayer,
        r.zonesLayer,
        r.heatLayer,
        r.connLayer,
        r.netLayer,
        r.routesLayer,
        r.virtLayer,
        r.roadEdgeLayer,
        r.roadNodeLayer,
        r.stopsLayer,
        r.overlayLayer,
        r.drawLayer,
      ],
      overlays: [popup, tooltip],
      view: new View({ center: BOGOTA_CENTER, zoom: 12 }),
    });
    r.map = map;
    r.streetsLayer.setSource(r.streetsSrc);
    r.zonesLayer.setSource(r.zonesSrc);
    r.heatLayer.setSource(r.heatSrc);
    r.connLayer.setSource(r.connSrc);
    r.netLayer.setSource(r.netSrc);
    r.routesLayer.setSource(r.routesSrc);
    r.virtLayer.setSource(r.virtSrc);
    r.roadEdgeLayer.setSource(r.roadEdgeSrc);
    r.roadNodeLayer.setSource(r.roadNodeSrc);
    r.stopsLayer.setSource(r.stopsSrc);
    r.overlayLayer.setSource(r.overlaySrc);
    r.drawLayer.setSource(r.drawSrc);

    map.on('singleclick', onSingleClick);
    map.on('pointermove', onPointerMove);
    map.on('moveend', onMoveEnd);
    map.on('movestart', hidePopup);
    void loadStreets();
    reportViewport();

    if (mapRef) {
      mapRef.current = {
        getCenter: () => {
          const [lon, lat] = toLonLat(map.getView().getCenter() as number[]);
          return { lat, lon };
        },
        getZoom: () => map.getView().getZoom() ?? 12,
        setView: (center, zoom) => {
          map.getView().animate({
            center: fromLonLat([center.lon, center.lat]),
            zoom: zoom ?? map.getView().getZoom(),
            duration: 400,
          });
        },
      };
    }

    return () => {
      map.setTarget(undefined);
      if (r.draw) map.removeInteraction(r.draw);
      if (r.modify) map.removeInteraction(r.modify);
      if (r.snap) map.removeInteraction(r.snap);
      if (mapRef) mapRef.current = null;
      popupEl.remove();
      tooltipEl.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Tool "red": activar Draw+Snap+Modify ──────────────────────────
  useEffect(() => {
    const r = refs.current;
    const map = r.map;
    if (!map || !r.draw || !r.modify || !r.snap) return;
    const interactions = map.getInteractions().getArray();
    if (tool === 'road') {
      if (!interactions.includes(r.draw)) map.addInteraction(r.draw);
      if (!interactions.includes(r.snap)) map.addInteraction(r.snap);
      if (!interactions.includes(r.modify)) map.addInteraction(r.modify);
    } else {
      map.removeInteraction(r.draw);
      map.removeInteraction(r.snap);
      map.removeInteraction(r.modify);
    }
  }, [tool]);

  // ── Visibilidad de capas ──────────────────────────────────────────
  useEffect(() => {
    const r = refs.current;
    r.stopsLayer.setVisible(layers.stops);
    r.netLayer.setVisible(layers.network);
    r.connLayer.setVisible(layers.connections);
    r.zonesLayer.setVisible(layers.zones);
    r.routesLayer.setVisible(layers.routes);
    r.virtLayer.setVisible(layers.virtualEdges);
    // LOD de la malla: nodos y aristas solo cerca del suelo o en modo
    // edición — a zoom ciudad son decenas de miles de features.
    r.roadEdgeLayer.setVisible(
      layers.roadMesh && (viewZoom >= 10 || tool === 'road')
    );
    r.roadNodeLayer.setVisible(
      layers.roadMesh && (viewZoom >= 11.5 || tool === 'road')
    );
    r.streetsLayer.setVisible(layers.streets);
    r.osmLayer?.setVisible(!layers.satellite);
    r.esriLayer?.setVisible(!!layers.satellite);
    // Si se enciende "Calles reales" sin mover el mapa, disparar la
    // carga del viewport actual (moveend ya la hace al panear).
    if (layers.streets && r.map) r.map.dispatchEvent('moveend');
  }, [layers, viewZoom, tool]);

  // ── FitBounds al primer load de paradas ───────────────────────────
  useEffect(() => {
    const r = refs.current;
    if (r.fitDone || stops.length === 0 || !r.map) return;
    r.fitDone = true;
    let minLon = Infinity, maxLon = -Infinity;
    let minLat = Infinity, maxLat = -Infinity;
    for (const s of stops) {
      if (s.lon < minLon) minLon = s.lon;
      if (s.lon > maxLon) maxLon = s.lon;
      if (s.lat < minLat) minLat = s.lat;
      if (s.lat > maxLat) maxLat = s.lat;
    }
    const padLon = (maxLon - minLon) * 0.05 || 0.01;
    const padLat = (maxLat - minLat) * 0.05 || 0.01;
    const sw = toLonLat([minLon - padLon, minLat - padLat]);
    const ne = toLonLat([maxLon + padLon, maxLat + padLat]);
    r.map.getView().fit([sw[0], sw[1], ne[0], ne[1]], {
      padding: [60, 60, 60, 60],
      duration: 400,
    });
  }, [stops]);

  // ── Paradas ───────────────────────────────────────────────────────
  useEffect(() => {
    const r = refs.current;
    r.stopsSrc.clear();
    if (stops.length === 0) return;
    const maxDemand = stops.reduce((m, s) => Math.max(m, s.demand || 0), 0);
    const feats: Feature[] = stops.map((s) => {
      const f = new Feature({
        geometry: new Point(fromLonLat([s.lon, s.lat])),
      });
      f.set('stop', s);
      f.set('r', radiusFor(s.demand || 0, maxDemand));
      return f;
    });
    r.stopsSrc.addFeatures(feats);
  }, [stops]);

  // Repaint de paradas al cambiar selección/conexión.
  useEffect(() => {
    refs.current.stopsSrc.changed();
  }, [selectedStopId, connectFirstId]);

  // ── Heatmap ───────────────────────────────────────────────────────
  useEffect(() => {
    const r = refs.current;
    const src = r.heatSrc;
    src.clear();
    if (!heatmapConfig) {
      r.heatLayer.setVisible(false);
      return;
    }
    r.heatLayer.setVisible(true);
    const cfg = heatmapConfig;
    const raw = stops
      .map((s) => {
        const value = variableValue(s, cfg.variable);
        return value === null ? null : { lat: s.lat, lon: s.lon, value };
      })
      .filter((p): p is { lat: number; lon: number; value: number } => p !== null);
    const aggregated =
      cfg.mode === 'grid' ? aggregateGrid(raw, cfg.cellMeters, cfg.aggregation) : raw;
    const max = aggregated.reduce((m, p) => Math.max(m, p.value), 0);
    const feats = aggregated.map((p) => {
      const f = new Feature({ geometry: new Point(fromLonLat([p.lon, p.lat])) });
      f.set('weight', normalizeValue(p.value, max, cfg.normalize));
      return f;
    });
    src.addFeatures(feats);
    r.heatLayer.set('weight', 'weight');
    r.heatLayer.set('radius', cfg.radius);
    r.heatLayer.set('blur', cfg.blur);
    r.heatLayer.set('opacity', cfg.opacity);
    const grad = HEAT_GRADIENTS[cfg.gradient];
    // Heatmap de OL v10 espera `string[]` de colores (stops uniformes).
    r.heatLayer.setGradient(
      Object.keys(grad)
        .map(Number)
        .sort((a, b) => a - b)
        .map((pos) => grad[pos])
    );
  }, [heatmapConfig, stops]);

  // ── Zonas ─────────────────────────────────────────────────────────
  useEffect(() => {
    const r = refs.current;
    r.zonesSrc.clear();
    if (!zones) return;
    r.zonesSrc.addFeatures(new GeoJSONFormat().readFeatures(zones));
  }, [zones]);

  // ── Conexiones parada→nodo ────────────────────────────────────────
  useEffect(() => {
    const r = refs.current;
    r.connSrc.clear();
    connections
      .filter((c) => !c.on_network && c.node_lat != null && c.node_lon != null)
      .forEach((c) => {
        const f = new Feature({
          geometry: lineBetween(
            c.lon, c.lat,
            c.node_lon as number, c.node_lat as number
          ),
        });
        f.set('conn', c);
        r.connSrc.addFeature(f);
      });
  }, [connections]);

  // ── Red vial (grafo GA) ───────────────────────────────────────────
  useEffect(() => {
    const r = refs.current;
    r.netSrc.clear();
    const feats: Feature[] = [];
    for (const e of networkEdges) {
      feats.push(
        new Feature({ geometry: lineBetween(e.a_lon, e.a_lat, e.b_lon, e.b_lat) })
      );
    }
    r.netSrc.addFeatures(feats);
  }, [networkEdges]);

  // ── Rutas ─────────────────────────────────────────────────────────
  useEffect(() => {
    const r = refs.current;
    r.routesSrc.clear();
    if (!routes.length) return;
    const byKey = new Map(stops.map((s) => [s.stop_key, s]));
    routes.filter((rt) => rt.is_active).forEach((route, idx) => {
      const coords = (route.stop_keys ?? [])
        .map((k) => byKey.get(k))
        .filter((s): s is MapStopListItem => !!s)
        .map((s) => [s.lon, s.lat] as [number, number]);
      if (coords.length < 2) return;
      const f = new Feature({ geometry: lineThrough(coords) });
      f.set('color', ROUTE_COLORS[idx % ROUTE_COLORS.length]);
      f.set('route', route);
      r.routesSrc.addFeature(f);
    });
  }, [routes, stops]);

  // ── Aristas virtuales ─────────────────────────────────────────────
  useEffect(() => {
    const r = refs.current;
    r.virtSrc.clear();
    virtualEdges.forEach((edge) => {
      if (
        edge.a_lat == null || edge.a_lon == null ||
        edge.b_lat == null || edge.b_lon == null
      ) return;
      const f = new Feature({
        geometry: lineBetween(edge.a_lon, edge.a_lat, edge.b_lon, edge.b_lat),
      });
      f.set('edge', edge);
      r.virtSrc.addFeature(f);
    });
  }, [virtualEdges]);

  // ── Malla vial del dataset ────────────────────────────────────────
  useEffect(() => {
    const r = refs.current;
    r.roadEdgeSrc.clear();
    r.roadNodeSrc.clear();
    roadEdges.forEach((edge) => {
      if (
        edge.a_lat == null || edge.a_lon == null ||
        edge.b_lat == null || edge.b_lon == null
      ) return;
      const f = new Feature({
        geometry: lineBetween(edge.a_lon, edge.a_lat, edge.b_lon, edge.b_lat),
      });
      f.set('edge', edge);
      r.roadEdgeSrc.addFeature(f);
    });
    roadNodes.forEach((node) => {
      const f = new Feature({
        geometry: new Point(fromLonLat([node.lon, node.lat])),
      });
      f.set('node', node);
      r.roadNodeSrc.addFeature(f);
    });
  }, [roadNodes, roadEdges]);

  // Snap de OL v10 acepta una sola fuente → snapSrc replica los puntos
  // de paradas + nodos viales (los Features pueden vivir en 2 fuentes).
  // Declarado DESPUÉS de los efectos que llenan stopsSrc/roadNodeSrc.
  useEffect(() => {
    const r = refs.current;
    r.snapSrc.clear();
    r.stopsSrc.forEachFeature((f) => r.snapSrc.addFeature(f));
    r.roadNodeSrc.forEachFeature((f) => r.snapSrc.addFeature(f));
  }, [stops, roadNodes, roadEdges]);

  // ── Overlay: conexión stop↔stop + borrador de ruta ────────────────
  useEffect(() => {
    const r = refs.current;
    r.overlaySrc.clear();
    if (connection) {
      const positions: [number, number][] =
        connection.path && connection.path.length >= 2
          ? connection.path
          : [connection.a, connection.b];
      const coords = positions.map(([lat, lon]) => [lon, lat] as [number, number]);
      const f = new Feature({ geometry: lineThrough(coords) });
      f.set('kind', 'connection');
      f.set('dashed', !connection.path);
      r.overlaySrc.addFeature(f);
    }
    if (routeDraft && routeDraft.coords.length >= 2) {
      const coords = routeDraft.coords.map(([lat, lon]) => [lon, lat] as [number, number]);
      const f = new Feature({ geometry: lineThrough(coords) });
      f.set('kind', 'routeDraft');
      r.overlaySrc.addFeature(f);
    }
  }, [connection, routeDraft]);

  // Etiqueta de distancia de la conexión en el punto medio.
  useEffect(() => {
    const r = refs.current;
    const el = r.tooltipEl;
    if (!connection || !el || !r.tooltip) return;
    const positions: [number, number][] =
      connection.path && connection.path.length >= 2
        ? connection.path
        : [connection.a, connection.b];
    const mid = positions[Math.floor(positions.length / 2)];
    el.textContent = connection.label;
    el.style.display = 'block';
    el.style.pointerEvents = 'none';
    r.tooltip.setPosition(fromLonLat([mid[1], mid[0]]));
    return () => {
      el.style.display = 'none';
    };
  }, [connection]);

  return (
    <div
      ref={containerRef}
      style={{ height: '100%', width: '100%', minHeight: 480 }}
    />
  );
};

export default MapCanvas;
