export const OBJECTIVE_LABELS: Record<string, string> = {
  efficiency: 'Eficiencia',
  equity: 'Equidad',
  coverage: 'Cobertura',
  transfers: 'Transferencias',
  travel_time_real: 'Tiempo viaje',
  operating_cost: 'Costo operativo',
  route_directness: 'Rectitud',
  economy: 'Economía',
  speed: 'Velocidad',
  speed_max: 'Velocidad máx.',
  accessibility: 'Accesibilidad',
  population_density: 'Densidad pob.',
  redundancy: 'Redundancia',
  emissions_estimate: 'Emisiones',
};

export const objectiveLabel = (name: string): string => OBJECTIVE_LABELS[name] ?? name;
