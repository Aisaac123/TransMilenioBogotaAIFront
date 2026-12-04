import { memo, useEffect, useMemo } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';
import type { HeatmapConfig, MapStopListItem } from '../../../services/types/maps.types';
import {
  aggregateGrid,
  HEAT_GRADIENTS,
  normalizeValue,
  variableValue,
} from './heatVariables';

interface HeatmapLayerProps {
  stops: MapStopListItem[];
  config: HeatmapConfig;
}

interface HeatLayerInstance extends L.Layer {
  setLatLngs: (points: [number, number, number][]) => void;
  redraw: () => void;
}

/**
 * Heatmap genérico por variable (§9.3): agrega en cliente (point|grid),
 * normaliza (linear|sqrt|log — demand es heavy-tailed) y pinta con
 * ``leaflet.heat`` de forma imperativa. Cambiar variable/modo NO
 * re-fetchea: solo re-agrega los stops ya en memoria (<300ms, §9.3).
 */
const HeatmapLayer = memo(({ stops, config }: HeatmapLayerProps) => {
  const map = useMap();

  const points = useMemo(() => {
    const raw = stops
      .map((s) => {
        const value = variableValue(s, config.variable);
        return value === null ? null : { lat: s.lat, lon: s.lon, value };
      })
      .filter((p): p is { lat: number; lon: number; value: number } => p !== null);

    const aggregated =
      config.mode === 'grid'
        ? aggregateGrid(raw, config.cellMeters, config.aggregation)
        : raw;

    const max = aggregated.reduce((m, p) => Math.max(m, p.value), 0);
    return aggregated.map((p) => ({
      lat: p.lat,
      lon: p.lon,
      intensity: normalizeValue(p.value, max, config.normalize),
    }));
  }, [stops, config]);

  useEffect(() => {
    if (points.length === 0) return;
    const heatLayer = (
      L as unknown as {
        heatLayer: (
          pts: [number, number, number][],
          opts: Record<string, unknown>
        ) => HeatLayerInstance;
      }
    ).heatLayer(
      points.map((p) => [p.lat, p.lon, p.intensity] as [number, number, number]),
      {
        radius: config.radius,
        blur: config.blur,
        maxZoom: 17,
        opacity: config.opacity,
        gradient: HEAT_GRADIENTS[config.gradient],
      }
    );
    heatLayer.addTo(map);
    return () => {
      map.removeLayer(heatLayer);
    };
    // Los puntos se recalculan dentro del mismo efecto vía `points`;
    // los escalares de config ya están en las deps.
  }, [map, points, config.radius, config.blur, config.opacity, config.gradient]);

  return null;
});
HeatmapLayer.displayName = 'HeatmapLayer';

export default HeatmapLayer;
