import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { MapStopListItem } from '../../../services/types/maps.types';
import StopsLayer from './StopsLayer';
import HeatmapLayer from './HeatmapLayer';

const BOGOTA_CENTER: [number, number] = [4.6097, -74.0817];
const ESRI_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

interface MapCanvasProps {
  stops: MapStopListItem[];
  showHeatmap: boolean;
  selectedStopId: number | null;
  onSelectStop: (stop: MapStopListItem | null) => void;
}

/** Encuadra el mapa cuando cambian las paradas (dataset cargado). */
const FitBounds = ({ stops }: { stops: MapStopListItem[] }) => {
  const map = useMap();
  useEffect(() => {
    if (stops.length === 0) return;
    const bounds = L.latLngBounds(
      stops.map((s) => [s.lat, s.lon] as [number, number])
    );
    map.fitBounds(bounds.pad(0.05));
    // Solo al cargar el dataset: stops es estable mientras no haya import.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stops.length === 0]);
  return null;
};

/**
 * Canvas Leaflet del editor: tiles Esri + capa de paradas + heatmap
 * opcional (§9). Las paradas son CircleMarkers (sin assets de iconos).
 */
const MapCanvas = ({ stops, showHeatmap, selectedStopId, onSelectStop }: MapCanvasProps) => {
  const heatPoints = useMemo(
    () =>
      stops.map((s) => ({
        lat: s.lat,
        lon: s.lon,
        intensity: Math.max(0.1, s.demand || 0.1),
      })),
    [stops]
  );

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
      <FitBounds stops={stops} />
      <StopsLayer
        stops={stops}
        selectedStopId={selectedStopId}
        onSelect={onSelectStop}
      />
      {showHeatmap && <HeatmapLayer points={heatPoints} />}
    </MapContainer>
  );
};

export default MapCanvas;
