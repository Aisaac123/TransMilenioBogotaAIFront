import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import type { 
  OptimizationParams,
  OptimizationStartRequest, 
  OptimizationStartResponse,
  OptimizationStartResponseV2,
  OptimizationStatus,
  RetrainRequest,
  RetrainResponse,
  AhpResponse
} from '../types/optimization.types';

/** Construye el body del contrato v2 (union discriminada por `mode`). */
export function buildV2Body(params: OptimizationParams): Record<string, unknown> {
  const gaParams = params.parameters;
  const mode = params.algorithm_mode ?? 'weighted';
  const isNsga = mode === 'nsga2' || mode === 'nsga3';

  const body: Record<string, unknown> = {
    mode,
    parameters: gaParams,
    fitness_weights: params.fitness_weights,
    operational: params.operational,
    // Eje cromosoma: 'individual' | 'map' (params.mode del wizard).
    optimization_mode: params.mode === 'map' ? 'map' : 'individual',
  };

  if (params.business_config) body.business_config = params.business_config;
  if (params.parallel_config) body.parallel_config = params.parallel_config;
  if (params.output_config) body.output_config = params.output_config;
  if (params.visualization_config) body.visualization_config = params.visualization_config;

  if (params.objectives && params.objectives.length > 0) {
    body.objectives = params.objectives;
  }
  if (params.normalization_mode) {
    body.normalization = params.normalization_mode;
  }

  if (isNsga) {
    if (params.nsga_params) body.nsga_params = params.nsga_params;
    // island solo existe en el contrato NSGA (extra='forbid' en weighted).
    // island_params != null => usuario activó islas (null = desactivado).
    const island = params.island_params != null;
    body.island = island;
    if (island && params.island_params) body.island_params = params.island_params;
  }

  return body;
}

export class OptimizationApi {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_CONFIG.BASE_URL;
  }

  async startOptimization(request: OptimizationStartRequest): Promise<OptimizationStartResponse> {
    const response = await fetch(
      `${this.baseUrl}${API_ENDPOINTS.OPTIMIZATION_START}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify(request),
      }
    );

    if (!response.ok) {
      throw new Error('Error starting optimization');
    }

    return response.json();
  }

  /** Arranque v2: union discriminada weighted|nsga2|nsga3 + eje cromosoma. */
  async startOptimizationV2(params: OptimizationParams): Promise<OptimizationStartResponseV2> {
    const response = await fetch(
      `${this.baseUrl}${API_ENDPOINTS.OPTIMIZATION_V2}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify(buildV2Body(params)),
      }
    );

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Error starting optimization (v2): ${response.status} ${detail.slice(0, 300)}`);
    }

    return response.json();
  }

  /** Toolbox AHP: pesos por comparación pareada + ratio de consistencia. */
  async ahpWeights(matrix: number[][], criteria?: string[]): Promise<AhpResponse> {
    const response = await fetch(
      `${this.baseUrl}${API_ENDPOINTS.OPTIMIZATION_AHP}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({ matrix, criteria }),
      }
    );

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`Error AHP (${response.status}): ${detail.slice(0, 300) || 'petición rechazada'}`);
    }

    return response.json();
  }

  async getOptimizationStatus(executionId: string): Promise<OptimizationStatus> {
    const response = await fetch(
      `${this.baseUrl}${API_ENDPOINTS.OPTIMIZATION_STATUS(executionId)}`,
      {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Error fetching optimization status');
    }

    return response.json();
  }

  async cancelOptimization(executionId: string): Promise<void> {
    const response = await fetch(
      `${this.baseUrl}${API_ENDPOINTS.OPTIMIZATION_CANCEL(executionId)}`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error('Error canceling optimization');
    }
  }

  async retrainOptimization(request: RetrainRequest): Promise<RetrainResponse> {
    const response = await fetch(
      `${this.baseUrl}${API_ENDPOINTS.OPTIMIZATION_RETRAIN}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify(request),
      }
    );

    if (!response.ok) {
      throw new Error('Error retraining optimization');
    }

    return response.json();
  }
}

export const optimizationApi = new OptimizationApi();
