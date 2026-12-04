import type {
  HeatAggregation,
  HeatGradient,
  HeatNormalize,
  MapStopListItem,
} from '../../../services/types/maps.types';

/**
 * Registry de variables del heatmap (§9.3) + agregación/modos.
 *
 * Variables de nivel punto disponibles ya (las de zona — ``zone.*``,
 * ``routes_through``, ``demand_per_capita`` — llegan con las APIs de
 * zonas/rutas en Fase 3; el registry las admite sin tocarlos aquí).
 */

export interface HeatVariableDef {
  id: string;
  label: string;
  group: 'base' | 'custom';
}

export const HEAT_VARIABLES: HeatVariableDef[] = [
  { id: 'density', label: 'Densidad de paradas', group: 'base' },
  { id: 'demand', label: 'Demanda', group: 'base' },
  { id: 'stratum', label: 'Estrato', group: 'base' },
];

/** Variables ``attrs.<key>`` descubiertas de los datos cargados. */
export const discoverAttrVariables = (stops: MapStopListItem[]): HeatVariableDef[] => {
  const keys = new Set<string>();
  for (const stop of stops) {
    const attrs = stop.attrs as Record<string, unknown> | undefined;
    if (!attrs) continue;
    for (const [k, v] of Object.entries(attrs)) {
      if (typeof v === 'number' && Number.isFinite(v)) keys.add(k);
    }
  }
  return [...keys].sort().map((k) => ({
    id: `attrs.${k}`,
    label: `Atributo: ${k}`,
    group: 'custom' as const,
  }));
};

/** Valor numérico de la variable en una parada (null si no aplica). */
export const variableValue = (stop: MapStopListItem, variable: string): number | null => {
  // Densidad = 1 por parada: en modo grid con agregación count/sum
  // muestra la concentración de paradas aunque no haya demanda cargada.
  if (variable === 'density') return 1;
  if (variable === 'demand') return stop.demand ?? null;
  if (variable === 'stratum') return stop.stratum ?? null;
  if (variable.startsWith('attrs.')) {
    const key = variable.slice('attrs.'.length);
    const attrs = stop.attrs as Record<string, unknown> | undefined;
    const v = attrs?.[key];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  }
  return null;
};

/** Normalización del valor crudo → [0,1] (§9.3: demand es heavy-tailed). */
export const normalizeValue = (value: number, max: number, mode: HeatNormalize): number => {
  if (max <= 0) return 0;
  const ratio = value / max;
  switch (mode) {
    case 'sqrt':
      return Math.sqrt(Math.max(0, ratio));
    case 'log':
      return Math.log1p(value) / Math.log1p(max);
    default:
      return Math.max(0, Math.min(1, ratio));
  }
};

export interface HeatPoint {
  lat: number;
  lon: number;
  intensity: number; // ya normalizada 0..1
}

const M_PER_DEG_LAT = 111_320;

/** Agrega puntos en celdas ~cellMeters con sum|avg|count (modo grid). */
export const aggregateGrid = (
  raw: { lat: number; lon: number; value: number }[],
  cellMeters: number,
  aggregation: HeatAggregation
): { lat: number; lon: number; value: number }[] => {
  const cellDeg = cellMeters / M_PER_DEG_LAT;
  const cells = new Map<string, { sum: number; count: number; lat: number; lon: number }>();
  for (const p of raw) {
    const cx = Math.floor(p.lon / cellDeg);
    const cy = Math.floor(p.lat / cellDeg);
    const key = `${cx},${cy}`;
    const cell = cells.get(key) ?? { sum: 0, count: 0, lat: 0, lon: 0 };
    cell.sum += p.value;
    cell.count += 1;
    cell.lat += p.lat;
    cell.lon += p.lon;
    cells.set(key, cell);
  }
  const out: { lat: number; lon: number; value: number }[] = [];
  for (const cell of cells.values()) {
    const value =
      aggregation === 'sum' ? cell.sum
      : aggregation === 'avg' ? cell.sum / cell.count
      : cell.count;
    out.push({
      lat: cell.lat / cell.count,
      lon: cell.lon / cell.count,
      value,
    });
  }
  return out;
};

/** Gradientes predefinidos para la Heatmap layer de OpenLayers (§9.3). */
export const HEAT_GRADIENTS: Record<HeatGradient, Record<number, string>> = {
  viridis: { 0.0: '#440154', 0.25: '#3b528b', 0.5: '#21918c', 0.75: '#5ec962', 1.0: '#fde725' },
  inferno: { 0.0: '#000004', 0.25: '#781c6d', 0.5: '#ed6925', 0.75: '#fbb61a', 1.0: '#fcffa4' },
  magma: { 0.0: '#000004', 0.25: '#51127c', 0.5: '#b73779', 0.75: '#fc8961', 1.0: '#fcfdbf' },
  turbo: { 0.0: '#30123b', 0.25: '#4662d7', 0.5: '#1ae4b6', 0.75: '#a4fc3c', 1.0: '#730d1a' },
  mono: { 0.0: '#f8f9fa', 0.5: '#868e96', 1.0: '#c92a2a' },
};

/** Paleta CSS lineal para la leyenda (mismos stops que el gradiente). */
export const gradientCss = (gradient: HeatGradient): string => {
  const stops = Object.entries(HEAT_GRADIENTS[gradient])
    .map(([pos, color]) => `${color} ${Number(pos) * 100}%`)
    .join(', ');
  return `linear-gradient(90deg, ${stops})`;
};
