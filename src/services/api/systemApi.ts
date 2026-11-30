import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import { apiFetch } from './http';
import type { WorkerConfigResponse } from '../types/system.types';

export class SystemApi {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_CONFIG.BASE_URL;
  }

  async getWorkerConfig(): Promise<WorkerConfigResponse> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.SYSTEM_WORKERS}`);
    if (!response.ok) {
      throw new Error('Error al obtener la configuración de workers');
    }
    return response.json();
  }

  /**
   * Actualiza overrides de runtime. `null` en una clave la restablece
   * al default de .env; las claves ausentes no se tocan.
   */
  async updateWorkerConfig(
    updates: Record<string, number | boolean | string | null>
  ): Promise<WorkerConfigResponse> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.SYSTEM_WORKERS}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => null);
      throw new Error(detail?.detail ?? 'Error al guardar la configuración de workers');
    }
    return response.json();
  }
}

export const systemApi = new SystemApi();
