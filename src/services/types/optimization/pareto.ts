/**
 * Dominio "pareto": frente de Pareto, su historial por generación y la
 * estimación de probabilidad de mejora de la próxima ejecución.
 */

export interface ParetoSolution {
  rank: number;
  is_pareto: boolean;
  slot: number | null;
  route_index: number | null;
  stops: string[];
  routes: Array<Record<string, unknown>>;
  fitness: number | null;
  total_distance: number | null;
  total_demand: number | null;
  objective_vector: Record<string, number>;
  /** Scores raw por familia ({familia: {métrica: valor}}), unidades reales. */
  raw_scores?: Record<string, Record<string, number>> | null;
  /** Tri-estado: true factible, false infactible, null/undefined no verificada. */
  feasible?: boolean | null;
  /** Rank TOPSIS dentro de la franja (no comparable entre slots). */
  topsis_rank?: number | null;
  topsis_score: number | null;
}

export interface ParetoResponse {
  execution_id: string;
  count: number;
  pareto_count: number;
  solutions: ParetoSolution[];
}

/** Snapshot del frente en una generación (pareto_history.jsonl/json). */
export interface ParetoHistoryEntry {
  /** Id estable de la solución (crc32 de su clave). */
  k: number;
  /** Fitness escalar en esa generación. */
  f: number | null;
  /** true = no dominada en esa generación. */
  p: boolean;
  /** Vector de objetivos normalizado. */
  ov: Record<string, number>;
}

export interface ParetoHistoryGeneration {
  gen: number;
  entries: ParetoHistoryEntry[];
  /** Solo modo franjas: "slot{n}_route{m}". */
  worker?: string;
}

export interface ParetoHistoryResponse {
  execution_id: string;
  mode: 'flat' | 'slots';
  generations: ParetoHistoryGeneration[];
}

/**
 * Estimación (Julstrom GECCO 2004) de la probabilidad de que la próxima
 * ejecución supere el mejor resultado hasta ahora, sobre las corridas
 * completadas del usuario con el mismo modo y algoritmo.
 */
export interface ImprovementProbability {
  mode: string;
  algorithm_mode?: string | null;
  sample_size: number;
  quality_metric?: 'hypervolume' | 'best_fitness' | null;
  best?: number | null;
  mean?: number | null;
  std?: number | null;
  p_next_run_parametric?: number | null;
  p_next_run_nonparametric?: number | null;
  p_at_least_one_in_m?: number | null;
  m?: number;
  reliable: boolean;
}
