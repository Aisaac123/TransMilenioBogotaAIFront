import { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';

export interface HeatPoint {
  lat: number;
  lon: number;
  intensity: number;
}

interface HeatmapLayerProps {
  points: HeatPoint[];
}

/**
 * Heatmap de demanda sobre el mapa (§9.3): ``leaflet.heat`` como capa
 * imperativa dentro del MapContainer de react-leaflet.
 */
const HeatmapLayer = ({ points }: HeatmapLayerProps) => {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) return;
    const maxIntensity = Math.max(...points.map((p) => p.intensity), 1);
    const layer = (L as unknown as { heatLayer: (...args: unknown[]) => L.Layer }).heatLayer(
      points.map((p) => [p.lat, p.lon, p.intensity / maxIntensity]),
      {
        radius: 28,
        blur: 18,
        maxZoom: 16,
        gradient: { 0.2: '#3b82f6', 0.5: '#f59e0b', 0.8: '#ef4444' },
      }
    );
    layer.addTo(map);
    return () => {
      map.removeLayer(layer);
    };
  }, [map, points]);

  return null;
};

export default HeatmapLayer;
