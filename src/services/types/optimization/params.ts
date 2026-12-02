/**
 * Dominio "params": configuración de entrada de la optimización
 * (request v1/v2) y respuestas de arranque/retrain/AHP.
 */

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
  // Contrato backend: buckets = List[int], weights = Dict[str, float]
  // (JSON degrada claves int a str; ver config_codec del algoritmo).
  stratification_buckets?: number[] | null;
  stratification_weights?: Record<string, number> | null;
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
  /** Semilla del GA para reproducibilidad (None = aleatoria del SO). */
  random_seed?: number | null;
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
  /** Dataset del editor de mapas: el backend exporta los archivos GA y
   *  la ejecución corre sobre ese mapa (PLAN_EDITOR_MAPAS §5.3). */
  dataset_id?: string | null;
}

export interface OptimizationStartResponse {
  execution_id: string;
  status: string;
  message: string;
  websocket_url: string;
}

export type OptimizationStartResponseV2 = Omit<OptimizationStartResponse, 'websocket_url'> & {
  config_resolved?: Record<string, unknown>;
  warnings?: string[];
  /** v2 devuelve `ws_url` (no `websocket_url` como v1). */
  ws_url?: string;
  websocket_url?: string;
};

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

export interface AhpResponse {
  weights: Record<string, number>;
  cr: number;
  consistent: boolean;
  lambda_max: number;
  warnings: string[];
}
