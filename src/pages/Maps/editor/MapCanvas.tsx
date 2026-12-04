import { useEffect, useMemo, type MutableRefObject } from 'react';
import {
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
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
import type { ConnectionLine, RouteDraft } from '../../../hooks/useMapEditor';
import type { LayerVisibility } from './LayerToggles';
import StopsLayer from './StopsLayer';
import HeatmapLayer from './HeatmapLayer';
import ZonesLayer from './ZonesLayer';
import RoutesLayer from './RoutesLayer';
import VirtualEdgesLayer from './VirtualEdgesLayer';
import NetworkLayer from './NetworkLayer';
import ConnectionsLayer from './ConnectionsLayer';
import RoadEditLayer from './RoadEditLayer';

const BOGOTA_CENTER: [number, number] = [4.6097, -74.0817];
const ESRI_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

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
  roadPendingKey?: string | null;
  roadPendingPoint?: { lat: number; lon: number } | null;
  networkEdges: MapNetworkEdge[];
  connections: MapStopConnection[];
  layers: LayerVisibility;
  mapClickEnabled: boolean;
  onMapClick: (lat: number, lon: number) => void;
  onStopClick: (stop: MapStopListItem) => void;
  onDeleteEdge?: (edge: MapVirtualEdge) => void;
  onDeleteRoute?: (route: MapRouteDraft) => void;
  onRecomputeRoute?: (route: MapRouteDraft) => void;
  onDeleteRoadNode?: (node: MapRoadNode) => void;
  onDeleteRoadEdge?: (edge: MapRoadEdge) => void;
  onCreateConnectionEdge?: (connection: MapStopConnection) => void;
  /** Ref opcional a la instancia Leaflet (SavedViewsPanel hace setView). */
  mapRef?: MutableRefObject<L.Map | null>;
}

/** Expone la instancia del mapa al padre sin acoplar el canvas. */
const MapInstanceBridge = ({
  mapRef,
}: {
  mapRef?: MutableRefObject<L.Map | null>;
}) => {
  const map = useMap();
  useEffect(() => {
    if (mapRef) mapRef.current = map;
    return () => {
      if (mapRef) mapRef.current = null;
    };
  }, [map, mapRef]);
  return null;
};

/** Encuadra el mapa cuando el dataset carga (vacío -> con puntos). */
const FitBounds = ({ stops }: { stops: MapStopListItem[] }) => {
  const map = useMap();
  const empty = stops.length === 0;
  useEffect(() => {
    if (empty) return;
    const bounds = L.latLngBounds(
      stops.map((s) => [s.lat, s.lon] as [number, number])
    );
    map.fitBounds(bounds.pad(0.05));
    // Solo al pasar de vacío a cargado; `stops` es estable entre imports.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empty]);
  return null;
};

/** Click crudo del mapa — solo activo con la herramienta "añadir". */
const MapClickHandler = ({
  enabled,
  onMapClick,
}: {
  enabled: boolean;
  onMapClick: (lat: number, lon: number) => void;
}) => {
  useMapEvents({
    click: (e) => {
      if (enabled) onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
};

/** Etiqueta permanente con la distancia de la conexión stop↔stop. */
const ConnectionLabel = ({ connection }: { connection: ConnectionLine }) => {
  // Si el backend devolvió el path por la red, la línea sigue las vías
  // reales; si no, cae a la recta origen→destino.
  const positions: [number, number][] =
    connection.path && connection.path.length >= 2
      ? connection.path
      : [connection.a, connection.b];
  const midpoint: [number, number] = positions[Math.floor(positions.length / 2)];
  const icon = L.divIcon({
    className: 'connection-label',
    html: `<div style="background:#fff;padding:2px 8px;border-radius:10px;
      border:1px solid #1971c2;font-size:11px;font-weight:600;
      white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.3)">${connection.label}</div>`,
    iconSize: [0, 0],
  });
  return (
    <>
      <Polyline
        positions={positions}
        pathOptions={{
          color: '#1971c2',
          weight: 4,
          dashArray: connection.path ? undefined : '6 6',
          opacity: 0.9,
        }}
      />
      <Marker position={midpoint} icon={icon} />
    </>
  );
};

/**
 * Canvas Leaflet del editor (§9): tiles Esri + paradas + heatmap +
 * conexión distancia. Las paradas usan renderer canvas (8k+ puntos).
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
  roadPendingKey,
  roadPendingPoint,
  networkEdges,
  connections,
  layers,
  mapClickEnabled,
  onMapClick,
  onStopClick,
  onDeleteEdge,
  onDeleteRoute,
  onRecomputeRoute,
  onDeleteRoadNode,
  onDeleteRoadEdge,
  onCreateConnectionEdge,
  mapRef,
}: MapCanvasProps) => {
  // Renderer canvas compartido: miles de CircleMarker SVG son lentos.
  const canvasRenderer = useMemo(() => L.canvas({ padding: 0.5 }), []);

  return (
    <MapContainer
      center={BOGOTA_CENTER}
      zoom={12}
      style={{ height: '100%', width: '100%', minHeight: 480 }}
      scrollWheelZoom
    >
      <TileLayer
        url={ESRI_URL}
        attribution='Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
        maxZoom={19}
      />
      {mapRef && <MapInstanceBridge mapRef={mapRef} />}
      <FitBounds stops={stops} />
      <MapClickHandler enabled={mapClickEnabled} onMapClick={onMapClick} />
      {layers.network && <NetworkLayer edges={networkEdges} />}
      {layers.stops && (
        <StopsLayer
          stops={stops}
          selectedStopId={selectedStopId}
          connectFirstId={connectFirstId}
          renderer={canvasRenderer}
          onSelect={onStopClick}
        />
      )}
      {connection && <ConnectionLabel connection={connection} />}
      {layers.connections && <ConnectionsLayer connections={connections} onCreateEdge={onCreateConnectionEdge} />}
      {heatmapConfig && <HeatmapLayer stops={stops} config={heatmapConfig} />}
      {layers.zones && <ZonesLayer zones={zones} />}
      {layers.routes && (
        <RoutesLayer
          routes={routes}
          stops={stops}
          onDelete={onDeleteRoute}
          onRecompute={onRecomputeRoute}
        />
      )}
      {layers.virtualEdges && <VirtualEdgesLayer edges={virtualEdges} onDelete={onDeleteEdge} />}
      {layers.roadMesh && (
        <RoadEditLayer
          nodes={roadNodes}
          edges={roadEdges}
          pendingKey={roadPendingKey}
          pendingPoint={roadPendingPoint}
          onDeleteNode={onDeleteRoadNode}
          onDeleteEdge={onDeleteRoadEdge}
        />
      )}
      {routeDraft && routeDraft.coords.length >= 2 && (
        <Polyline
          positions={routeDraft.coords}
          pathOptions={{ color: '#2f9e44', weight: 3, dashArray: '2 6' }}
        />
      )}
    </MapContainer>
  );
};

export default MapCanvas;
