/**
 * Catálogo de objetivos del ParameterRegistry (backend).
 * Los "core" son los que entran al frente por defecto; el resto son
 * implementables adicionales. Los valores coinciden con las claves de
 * FitnessWeights (los 14 criterios que el evaluador consume).
 */
export const OBJECTIVE_OPTIONS = [
  { value: 'efficiency', label: 'Eficiencia' },
  { value: 'equity', label: 'Equidad' },
  { value: 'coverage', label: 'Cobertura' },
  { value: 'transfers', label: 'Transferencias' },
  { value: 'travel_time_real', label: 'Tiempo de viaje real' },
  { value: 'operating_cost', label: 'Costo operativo' },
  { value: 'route_directness', label: 'Rectitud de ruta' },
  { value: 'economy', label: 'Economía' },
  { value: 'speed', label: 'Velocidad' },
  { value: 'speed_max', label: 'Velocidad máxima' },
  // accessibility: implementable=False en el registry (sin datos PCD) —
  // se reporta como KPI, no entra al frente de Pareto.
  { value: 'accessibility', label: 'Accesibilidad (datos limitados)' },
  { value: 'population_density', label: 'Densidad poblacional' },
  { value: 'redundancy', label: 'Redundancia' },
  { value: 'emissions_estimate', label: 'Emisiones estimadas' },
];

export const CORE_OBJECTIVE_NAMES = [
  'efficiency', 'equity', 'coverage', 'transfers',
  'travel_time_real', 'operating_cost', 'route_directness',
];
