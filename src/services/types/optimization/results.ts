/**
 * Dominio "results": payload de resultados de una ejecución
 * (``/results/{id}``), estado de progreso en vivo y entrada del historial.
 */
import type {
  AlgorithmMode,
  BusinessConfig,
  DistanceBiasRange,
  FitnessWeights,
  IslandParams,
  NormalizationMode,
  NsgaParams,
  OutputConfig,
  ParallelConfig,
} from './params';

export interface KPIs {
  // KPIs de negocio
  total_demand_served: number;
  avg_travel_time_min: number;
  total_distance_km: number;
  coverage_pct: number;
  equity_score: number | null;
  operating_cost: number | null;
  fleet_utilization: number | null;

  // KPIs del algoritmo genético
  convergence_generation?: number;
  initial_fitness?: number;
  fitness_improvement?: number;
  fitness_improvement_pct?: number;
  avg_fitness_population?: number;
  worst_fitness?: number;
  population_diversity?: number;
  num_routes_generated?: number;
  avg_stops_per_route?: number;
  time_per_generation?: number;
  effective_mutation_rate?: number;
  effective_crossover_rate?: number;
  completed_time_slots?: number;
  avg_fitness_per_slot?: number;

  // Métricas avanzadas del AG
  fitness_history_json?: string;
  population_fitness_history_json?: string;
  hamming_distance_avg?: number;
  genetic_entropy?: number;
  selection_pressure?: number;
  convergence_rate?: number;
  generations_to_threshold?: number;
  hypervolume?: number;
  spacing_metric?: number;
  /** Solo NSGA: brecha del frente (NN máx/media). Alto = probablemente hay mejores soluciones. */
  improvement_potential?: number | null;
}

export interface ExecutionInfo {
  id: string;
  execution_id: string;
  mode: string;
  status: string;
  /** Algoritmo resuelto: 'weighted' | 'nsga2' | 'nsga3' (null en v1 legacy). */
  algorithm_mode?: AlgorithmMode | null;
  progress: number;
  current_generation?: number;
  total_generations?: number;
  current_time_slot?: number;
  total_time_slots?: number;
  best_fitness?: number;
  started_at?: string;
  completed_at?: string;
  estimated_completion?: string;
  duration_seconds?: number;
  population_size?: number;
  error_message?: string;
  /** Dataset del editor de mapas usado por la ejecución (null = datos ETL globales). */
  dataset_id?: string | null;
  dataset_name?: string | null;
  created_at: string;
  updated_at: string;
  // KPIs del algoritmo genético (incluidos aquí para facilitar el acceso)
  convergence_generation?: number;
  initial_fitness?: number;
  fitness_improvement?: number;
  fitness_improvement_pct?: number;
  avg_fitness_population?: number;
  worst_fitness?: number;
  population_diversity?: number;
  num_routes_generated?: number;
  avg_stops_per_route?: number;
  time_per_generation?: number;
  effective_mutation_rate?: number;
  effective_crossover_rate?: number;
  completed_time_slots?: number;
  avg_fitness_per_slot?: number;
  hamming_distance_avg?: number;
  genetic_entropy?: number;
  selection_pressure?: number;
  convergence_rate?: number;
  generations_to_threshold?: number;
  hypervolume?: number;
  spacing_metric?: number;
  improvement_potential?: number | null;
}

export interface GAConfig {
  population_size: number;
  generations: number;
  mutation_rate: number;
  crossover_rate: number;
  elitism_count: number;
  tournament_size: number;
  min_route_length: number;
  max_route_length: number;
  distance_bias_km: DistanceBiasRange[] | DistanceBiasRange | number;
  enable_dijkstra_decoding: boolean;
  max_travel_time_min: number;
  fitness_weight_efficiency: number;
  fitness_weight_economy: number;
  fitness_weight_equity: number;
  fitness_weight_coverage: number;
  fitness_weight_transfers: number;
  fitness_weight_speed: number;
}

export interface OperationalConfig {
  bus_capacity: number;
  service_hours_start: number;
  service_hours_end: number;
  time_slot_interval: number;
  num_routes_per_slot: number;
  enable_time_slots: boolean;
}

export interface TechnicalConfig {
  checkpoint_interval: number;
  log_interval: number;
  demand_sample_ratio: number;
  demand_filter_threshold: number;
  enable_numpy_vectorization: boolean;
  enable_spatial_index: boolean;
  enable_performance_timer: boolean;
  visualization_graph: string;
  enable_visualization: boolean;
  /** Null cuando la ejecución no tiene config paralela asociada. */
  num_workers: number | null;
}

export interface OptimizationResults {
  execution: ExecutionInfo;
  ga_config?: GAConfig;
  operational_config?: OperationalConfig;
  technical_config?: TechnicalConfig;
  business_config?: BusinessConfig | null;
  parallel_config?: ParallelConfig | null;
  output_config?: OutputConfig | null;
  parameters?: Record<string, unknown>;
  fitness_weights?: Partial<FitnessWeights>;
  results_by_slot: Record<string, unknown>;
  kpis: KPIs;
  route_stops?: Array<Record<string, unknown>>;
  /** Snapshot config_resolved.multi_objective del request v2 (si aplica). */
  multi_objective?: {
    algorithm_mode?: AlgorithmMode;
    objectives?: string[] | null;
    normalization_mode?: NormalizationMode | null;
    nsga_params?: NsgaParams | null;
    island_params?: IslandParams | null;
    objective_weights?: Record<string, number> | null;
    /** Flag de islas del request (true aunque island_params venga vacío). */
    island?: boolean;
    /** Eje cromosoma del request: 'individual' | 'map'. */
    optimization_mode?: 'individual' | 'map';
  } | null;
}

export interface Execution {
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
}

/** Progreso de una tarea de franja (worker) reportado en vivo. */
export interface ExecutionWorkerProgress {
  slot?: number;
  route?: number;
  generation?: number;
  total_generations?: number;
  stage?: string;
  /** Fracción 0-100 del encargo de ESA tarea (no del global). */
  progress?: number;
}

export interface OptimizationStatus {
  execution_id: string;
  status: string;
  progress: number;
  current_generation?: number;
  total_generations?: number;
  current_time_slot?: number;
  total_time_slots?: number;
  best_fitness?: number;
  started_at?: string;
  estimated_completion?: string;
  /** Etapa del pipeline (efímera durante preparación; ver executionStage). */
  stage?: string;
  /** Detalle por tarea de franja mientras corre en modo slots. */
  workers?: ExecutionWorkerProgress[];
  workers_held?: number;
  workers_desired?: number;
}
