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
  MapRouteDraft,
  MapStopListItem,
  MapVirtualEdge,
  ZonesGeoJSON,
} from '../../../services/types/maps.types';
import type { ConnectionLine, RouteDraft } from '../../../hooks/useMapEditor';
import StopsLayer from './StopsLayer';
import HeatmapLayer from './HeatmapLayer';
import ZonesLayer from './ZonesLayer';
import RoutesLayer from './RoutesLayer';
import VirtualEdgesLayer from './VirtualEdgesLayer';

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
  mapClickEnabled: boolean;
  onMapClick: (lat: number, lon: number) => void;
  onStopClick: (stop: MapStopListItem) => void;
  onDeleteEdge?: (edge: MapVirtualEdge) => void;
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
  const midpoint: [number, number] = [
    (connection.a[0] + connection.b[0]) / 2,
    (connection.a[1] + connection.b[1]) / 2,
  ];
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
        positions={[connection.a, connection.b]}
        pathOptions={{ color: '#1971c2', weight: 3, dashArray: '6 6' }}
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
  mapClickEnabled,
  onMapClick,
  onStopClick,
  onDeleteEdge,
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
      <StopsLayer
        stops={stops}
        selectedStopId={selectedStopId}
        connectFirstId={connectFirstId}
        renderer={canvasRenderer}
        onSelect={onStopClick}
      />
      {connection && <ConnectionLabel connection={connection} />}
      {heatmapConfig && <HeatmapLayer stops={stops} config={heatmapConfig} />}
      <ZonesLayer zones={zones} />
      <RoutesLayer routes={routes} stops={stops} />
      <VirtualEdgesLayer edges={virtualEdges} onDelete={onDeleteEdge} />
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
