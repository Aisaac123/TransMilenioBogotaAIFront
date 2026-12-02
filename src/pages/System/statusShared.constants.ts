export type ConfigValue = number | boolean | string | null;
export type ConfigForm = Record<string, ConfigValue>;

export const fmtMb = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(0)} MB`);
export const fmtTime = (ts: number | null) =>
  ts ? new Date(ts).toLocaleTimeString('es-CO', { hour12: false }) : '—';

export const STATUS_COLOR: Record<string, string> = {
  running: 'green',
  pending: 'yellow',
  completed: 'blue',
  failed: 'red',
  cancelled: 'gray',
  canceled: 'gray',
};

export const STATUS_LABELS: Record<string, string> = {
  running: 'En curso',
  pending: 'En cola',
  completed: 'Completada',
  failed: 'Fallida',
  cancelled: 'Cancelada',
  canceled: 'Cancelada',
};

// Mismo criterio que History: 'weighted' es el alias del algoritmo ponderado
// sobre cromosoma individual; 'map'/'mapa' es el modo mapa de rutas.
export const MODE_LABELS: Record<string, string> = {
  individual: 'Individual',
  weighted: 'Individual',
  map: 'Mapa',
  mapa: 'Mapa',
};

export const ALGORITHM_LABELS: Record<string, string> = {
  weighted: 'Ponderado',
  nsga2: 'NSGA-II',
  nsga3: 'NSGA-III',
};
