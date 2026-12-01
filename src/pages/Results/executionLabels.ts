export const ALGORITHM_LABELS: Record<string, string> = {
  weighted: 'Ponderado',
  nsga2: 'NSGA-II',
  nsga3: 'NSGA-III',
};

// 'weighted' en BD = algoritmo ponderado con cromosoma individual
// (alias de 'individual' en el motor v1).
export const MODE_LABELS: Record<string, string> = {
  individual: 'Rutas individuales',
  map: 'Mapa de rutas',
  mapa: 'Mapa de rutas',
  weighted: 'Rutas individuales',
};
