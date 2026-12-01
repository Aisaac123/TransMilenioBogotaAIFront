/**
 * Etapas de ejecución reportadas por el backend (campo `stage` del status
 * en vivo, desde progress.json).
 *
 * Cobertura del pipeline completo: cola -> spawn -> preparación del motor
 * -> evolución -> consolidación/guardado -> persistencia en BD.
 */
export const EXECUTION_STAGE_LABELS: Record<string, string> = {
  queued: 'En cola, esperando turno…',
  spawning: 'Lanzando proceso de optimización…',
  loading_data: 'Cargando datos de red y demanda…',
  boot: 'Iniciando workers…',
  configuring: 'Configurando motor de optimización…',
  restoring_population: 'Restaurando checkpoint…',
  seeding: 'Sembrando población inicial…',
  evaluating_population: 'Evaluando población inicial…',
  evolving: 'Evolucionando población…',
  consolidating: 'Consolidando resultados por franja…',
  saving: 'Guardando modelo y resultados…',
  generating_visualizations: 'Generando visualizaciones…',
  persisting: 'Persistiendo resultados en base de datos…',
};

export const executionStageLabel = (stage?: string | null): string | null =>
  stage ? EXECUTION_STAGE_LABELS[stage] ?? null : null;
