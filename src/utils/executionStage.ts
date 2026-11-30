/**
 * Etapas de arranque del motor de optimización reportadas por el backend
 * (campo `stage` del status en vivo, desde progress.json).
 *
 * Son efímeras: solo existen mientras el AG inicializa (antes de la
 * generación 0). Una vez que empiezan las generaciones el campo desaparece.
 */
export const EXECUTION_STAGE_LABELS: Record<string, string> = {
  boot: 'Iniciando workers…',
  restoring_population: 'Restaurando checkpoint…',
  seeding: 'Sembrando población inicial…',
  evaluating_population: 'Evaluando población inicial…',
};

export const executionStageLabel = (stage?: string | null): string | null =>
  stage ? EXECUTION_STAGE_LABELS[stage] ?? null : null;
