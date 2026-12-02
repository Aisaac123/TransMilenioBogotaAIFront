/** Tipos del canal /ws/system y de la config de workers en caliente. */

export interface SystemResources {
  cpu_usage: number;
  memory_usage: number;
  memory_used_mb: number;
  memory_total_mb: number;
  disk_usage: number;
  disk_used_gb: number;
  disk_total_gb: number;
}

export interface WorkerLease {
  slot: number | null;
  owner: string;
  pid: number | null;
  age_seconds: number | null;
}

export interface SystemPool {
  total: number;
  free: number;
  held: number;
  leases: WorkerLease[];
}

export interface SystemExecution {
  execution_id: string;
  status: string;
  mode: string | null;
  algorithm_mode: string | null;
  progress: number | null;
  current_generation: number | null;
  total_generations: number | null;
  workers: unknown;
  workers_held: number | null;
  workers_desired: number | null;
  phase: string | null;
  started_at: string | null;
}

export interface SystemMonitor {
  adjusted_workers: number | null;
  state_updated_at: number | null;
  running: boolean;
}

/** Respuesta de GET/PUT /system/workers. */
export interface WorkerConfigResponse {
  effective: Record<string, number | boolean | string | null>;
  overrides: Record<string, number | boolean | string | null>;
  /** Defaults de env sin overrides — la UI compara effective vs defaults
      para marcar qué campos difieren realmente del default. */
  defaults?: Record<string, number | boolean | string | null>;
  /** Solo en PUT: pool ya recalculado tras guardar (update instantáneo). */
  pool?: SystemPool;
}

/** Snapshot completo que empuja /ws/system cada ~4s. */
export interface SystemSnapshot {
  type: 'system';
  resources: SystemResources;
  pool: SystemPool;
  executions: SystemExecution[];
  monitor: SystemMonitor;
  config: WorkerConfigResponse;
}

/** Push ligero de /ws/system cuando cambian los leases del pool (~0.5s). */
export interface SystemPoolUpdate {
  type: 'pool';
  pool: SystemPool;
}

export type SystemWsMessage = SystemSnapshot | SystemPoolUpdate;
