/**
 * Fachada de tipos de optimización. La implementación vive en
 * ``types/optimization/`` dividida por dominio:
 * - ``params.ts``   — configuración de request/respuesta (GA, MO, AHP, retrain).
 * - ``pareto.ts``   — frente de Pareto, historial y probabilidad de mejora.
 * - ``results.ts``  — payload de resultados, KPIs, estado en vivo, historial.
 *
 * Los imports ``from '.../optimization.types'`` siguen funcionando.
 */
export type {
  AhpResponse,
  AlgorithmMode,
  BusinessConfig,
  DistanceBiasRange,
  FitnessWeights,
  GAParams,
  IslandParams,
  NormalizationMode,
  NsgaParams,
  OperationalParams,
  OptimizationParams,
  OptimizationStartResponse,
  OptimizationStartResponseV2,
  OutputConfig,
  ParallelConfig,
  RetrainRequest,
  RetrainResponse,
  VisualizationConfig,
} from './optimization/params';

export type {
  ImprovementProbability,
  ParetoHistoryEntry,
  ParetoHistoryGeneration,
  ParetoHistoryResponse,
  ParetoResponse,
  ParetoSolution,
} from './optimization/pareto';

export type {
  Execution,
  ExecutionInfo,
  ExecutionWorkerProgress,
  GAConfig,
  KPIs,
  OperationalConfig,
  OptimizationResults,
  OptimizationStatus,
  TechnicalConfig,
} from './optimization/results';
