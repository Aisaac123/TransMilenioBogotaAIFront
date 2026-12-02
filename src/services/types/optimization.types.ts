export interface OperationalParams {
  service_hours_start: number;
  service_hours_end: number;
  time_slot_interval: number;
  num_routes_per_slot: number;
  enable_time_slots: boolean;
}

export interface BusinessConfig {
  morning_peak_start?: number;
  morning_peak_end?: number;
  afternoon_peak_start?: number;
  afternoon_peak_end?: number;
  peak_hour_speed_factor?: number;
  urban_default_speed?: number;
  highway_default_speed?: number;
  trunk_default_speed?: number;
  residential_default_speed?: number;
  max_speed?: number;
  crs_target?: string;
  crs_source?: string;
  min_stops?: number;
  max_stops?: number;
  min_routes_per_stop?: number;
  max_distance?: number;
  min_distance?: number;
  demand_default?: number;
  demand_min_threshold?: number;
  demand_max_threshold?: number;
  demand_peak_hour_factor?: number;
  stratification_default?: number;
  stratification_buckets?: number | null;
  stratification_weights?: number[] | null;
  max_transfers?: number;
  transfer_average_time?: number;
  coverage_stop_radius?: number;
  coverage_min?: number;
  coverage_target?: number;
}

export interface DistanceBiasRange {
  min: number;
  max: number;
  weight: number;
}

export interface GAParams {
  population_size: number;
  generations: number;
  mutation_rate: number;
  crossover_rate: number;
  elitism_count: number;
  tournament_size: number;
  min_route_length: number;
  max_route_length: number;
  distance_bias_km: DistanceBiasRange[];
  max_travel_time_min: number;
  bus_capacity: number;
  checkpoint_interval: number;
  log_interval: number;
  demand_sample_ratio: number;
  demand_filter_threshold: number;
  enable_numpy_vectorization: boolean;
  enable_spatial_index: boolean;
  enable_performance_timer: boolean;
  enable_connectivity_validation: boolean;
  connectivity_penalty: number;
  enable_population_fitness_history?: boolean;
  // Estrategia de población inicial (seeder v2): random | demand_guided |
  // warm_start | hybrid. hybrid mezcla las anteriores según seeding_ratios.
  seeding_strategy?: 'random' | 'demand_guided' | 'warm_start' | 'hybrid';
  seeding_ratios?: Record<string, number>;
}

export interface FitnessWeights {
  efficiency: number;
  economy: number;
  equity: number;
  coverage: number;
  transfers: number;
  speed: number;
  speed_max: number;
  travel_time_real: number;
  operating_cost: number;
  route_directness: number;
  accessibility: number;
  population_density: number;
  redundancy: number;
  emissions_estimate: number;
}

export interface ParallelConfig {
  enable_monitoring?: boolean;
  monitoring_interval?: number;
  adjustment_cooldown?: number;
  log_resource_usage?: boolean;
  max_cpu_percent?: number;
  max_memory_percent?: number;
  max_memory_mb?: number;
  throttle_on_limit?: boolean;
  throttle_factor?: number;
  num_workers?: number;
  enable_dynamic_workers?: boolean;
  min_workers?: number;
  max_workers?: number;
  ideal_workers?: number;
  consecutive_threshold?: number;
  ideal_cpu_percent?: number;
  ideal_memory_percent?: number;
  prolonged_usage_threshold?: number;
}

export interface OutputConfig {
  save_suggested_routes?: boolean;
  save_population?: boolean;
  save_fitness_history?: boolean;
  output_dir?: string;
}

export interface VisualizationConfig {
  visualization_graph: string;
  enable_visualization: boolean;
}

// ---------------------------------------------------------------------------
// Contrato v2 — motor multi-objetivo (weighted | nsga2 | nsga3)
// ---------------------------------------------------------------------------

export type AlgorithmMode = 'weighted' | 'nsga2' | 'nsga3';
export type NormalizationMode = 'adaptive' | 'static';

export interface NsgaParams {
  reference_divisions?: number;
}

export interface IslandParams {
  num_islands?: number;
  topology?: 'ring' | 'star' | 'broadcast' | 'fully_connected' | 'random';
  migration_interval?: number;
  migrants_count?: number;
  migrant_policy?: 'random' | 'crowding' | 'fitness';
  adaptive?: boolean;
}

export interface OptimizationParams {
  mode: string;
  parameters: GAParams;
  fitness_weights: FitnessWeights;
  operational: OperationalParams;
  business_config?: BusinessConfig;
  parallel_config?: ParallelConfig;
  output_config?: OutputConfig;
  visualization_config?: VisualizationConfig;
  // --- Motor MO (v2) ---
  algorithm_mode?: AlgorithmMode;
  objectives?: string[] | null;
  normalization_mode?: NormalizationMode;
  nsga_params?: NsgaParams;
  island_params?: IslandParams | null;
  /** Pesos TOPSIS por objetivo (salida del toolbox AHP). */
  objective_weights?: Record<string, number> | null;
}

export type OptimizationStartResponseV2 = Omit<OptimizationStartResponse, 'websocket_url'> & {
  config_resolved?: Record<string, unknown>;
  warnings?: string[];
  /** v2 devuelve `ws_url` (no `websocket_url` como v1). */
  ws_url?: string;
  websocket_url?: string;
};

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

export interface AhpResponse {
  weights: Record<string, number>;
  cr: number;
  consistent: boolean;
  lambda_max: number;
  warnings: string[];
}

export interface KPIs {
  // KPIs de negocio
  total_demand_served: number;
  avg_travel_time_min: number;
  total_distance_km: number;
  coverage_pct: number;
  equity_score: number;
  operating_cost: number;
  fleet_utilization: number;
  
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

export interface OptimizationStartResponse {
  execution_id: string;
  status: string;
  message: string;
  websocket_url: string;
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

export interface RetrainRequest {
  /** Ejecución origen: el backend resuelve el checkpoint en el servidor. */
  source_execution_id?: string;
  /** Compatibilidad legada; preferir source_execution_id. */
  checkpoint_path?: string;
  additional_generations: number;
  config?: OptimizationParams;
}

export interface RetrainResponse {
  execution_id: string;
  status: string;
  message: string;
  websocket_url: string;
}
