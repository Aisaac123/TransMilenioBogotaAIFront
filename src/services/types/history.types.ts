import type { FitnessWeights } from './optimization.types';

export interface ExecutionSummary {
  execution_id: string;
  timestamp: string;
  mode: string;
  status: string;
  progress?: number;
  current_generation?: number;
  total_generations?: number;
  duration_seconds?: number;
  best_fitness?: number;
  /** Hipervolumen del frente Pareto (solo ejecuciones NSGA-II/III). */
  hypervolume?: number | null;
  parameters?: Record<string, unknown>;
  /** Algoritmo usado: 'weighted' | 'nsga2' | 'nsga3' (si el backend lo expone). */
  algorithm_mode?: string | null;
  /** Pool compartido de workers (solo mientras corre). */
  workers?: Array<{ slot?: number; route?: number }> | null;
  workers_held?: number | null;
  workers_desired?: number | null;
  /** Dataset del editor de mapas usado (null = datos ETL globales). */
  dataset_id?: string | null;
}

export interface HistoryListResponse {
  executions: ExecutionSummary[];
  total: number;
  limit: number;
  offset: number;
}

export interface ExecutionDetail {
  execution_id: string;
  timestamp: string;
  mode: string;
  status: string;
  progress?: number;
  current_generation?: number;
  total_generations?: number;
  current_time_slot?: number;
  total_time_slots?: number;
  best_fitness?: number;
  started_at?: string;
  estimated_completion?: string;
  error_message?: string;
  parameters?: Record<string, unknown>;
  fitness_weights?: Partial<FitnessWeights>;
  results_by_slot?: Record<string, unknown>;
  kpis?: Record<string, unknown>;
  duration_seconds?: number;
  population_size?: number;
  algorithm_mode?: string | null;
  /** Dataset del editor de mapas usado (null = datos ETL globales). */
  dataset_id?: string | null;
}
