import { CheckCircle2, CircleDashed, Clock, Square, XCircle } from 'lucide-react';
import type { ExecutionSummary } from '../../services/types/history.types';

export const STATUS_META: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  completed: { label: 'Completado', color: 'green', icon: <CheckCircle2 size={13} /> },
  failed: { label: 'Fallido', color: 'red', icon: <XCircle size={13} /> },
  running: { label: 'En curso', color: 'yellow', icon: <Clock size={13} /> },
  pending: { label: 'En cola', color: 'blue', icon: <CircleDashed size={13} /> },
  cancelled: { label: 'Detenida', color: 'orange', icon: <Square size={13} /> },
  canceled: { label: 'Detenida', color: 'orange', icon: <Square size={13} /> },
  under_review: { label: 'En Revisión', color: 'yellow', icon: <Clock size={13} /> },
  applied: { label: 'Aplicado', color: 'blue', icon: <CheckCircle2 size={13} /> },
  discarded: { label: 'Descartado', color: 'gray', icon: <CircleDashed size={13} /> },
};

export const ACTIVE_STATUSES = new Set(['pending', 'running']);
export const PAGE_SIZE = 10;

// `execution.mode` en BD puede ser 'individual' | 'map' | 'weighted':
// para el algoritmo ponderado + cromosoma individual el backend guarda
// 'weighted' (alias de 'individual' en el motor v1). NSGA nunca aparece
// aquí — el algoritmo viaja en `algorithm_mode`.
export const MODE_LABELS: Record<string, string> = {
  individual: 'Rutas individuales',
  map: 'Mapa de rutas',
  mapa: 'Mapa de rutas',
  weighted: 'Rutas individuales',
};

// Opciones del filtro: el modo en BD mezcla eje cromosoma ('individual' |
// 'map') con el alias 'weighted' (ponderado + cromosoma individual). El
// filtro agrupa por eje cromosoma: "Rutas individuales" incluye weighted.
export const MODE_GROUPS: Record<string, string> = {
  individual: 'individual',
  weighted: 'individual',
  map: 'map',
  mapa: 'map',
};

export const MODE_FILTER_OPTIONS = [
  { value: 'individual', label: 'Rutas individuales' },
  { value: 'map', label: 'Mapa de rutas' },
];

export const ALGORITHM_LABELS: Record<string, string> = {
  weighted: 'Ponderado',
  nsga2: 'NSGA-II',
  nsga3: 'NSGA-III',
};

export const getStatusMeta = (status: ExecutionSummary['status']) =>
  STATUS_META[status] ?? { label: status, color: 'gray', icon: <CircleDashed size={13} /> };
