import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import { apiFetch } from './http';
import type { ImprovementProbability, OptimizationResults, ParetoHistoryResponse, ParetoResponse } from '../types/optimization.types';

export class ResultsApi {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_CONFIG.BASE_URL;
  }

  async getResults(executionId: string): Promise<OptimizationResults> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.RESULTS(executionId)}`
    );

    if (!response.ok) {
      throw new Error('Error al obtener los resultados');
    }

    return response.json();
  }

  async getVisualization(executionId: string, vizType: string): Promise<{ s3_key: string; message: string }> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.RESULTS_VISUALIZATION(executionId, vizType)}`
    );

    if (!response.ok) {
      throw new Error('Error al obtener la visualización');
    }

    return response.json();
  }

  /** Frente de Pareto + ranking TOPSIS de la ejecución (plan v2). */
  async getPareto(executionId: string): Promise<ParetoResponse> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.RESULTS_PARETO(executionId)}`
    );

    if (!response.ok) {
      throw new Error('Error al obtener las soluciones de Pareto');
    }

    return response.json();
  }

  /** Evolución del frente de Pareto por generación (snapshots del motor). */
  async getParetoHistory(executionId: string): Promise<ParetoHistoryResponse> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.RESULTS_PARETO_HISTORY(executionId)}`
    );

    if (!response.ok) {
      throw new Error('Error al obtener el historial de Pareto');
    }

    return response.json();
  }

  /** Probabilidad estimada de mejora en la próxima ejecución (Julstrom 2004). */
  async getImprovementProbability(
    mode: string,
    algorithmMode?: string | null,
    m = 5
  ): Promise<ImprovementProbability> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.RESULTS_IMPROVEMENT_PROBABILITY(mode, algorithmMode ?? undefined, m)}`
    );

    if (!response.ok) {
      throw new Error('Error al obtener la probabilidad de mejora');
    }

    return response.json();
  }
}

export const resultsApi = new ResultsApi();
