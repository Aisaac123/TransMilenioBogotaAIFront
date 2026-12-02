import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import { apiFetch, throwForStatus } from './http';
import type { DashboardResponse } from '../types/dashboard.types';

export class DashboardApi {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_CONFIG.BASE_URL;
  }

  async getDashboardData(): Promise<DashboardResponse> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.DASHBOARD}`);

    if (!response.ok) {
      await throwForStatus(response, 'Error al obtener los datos del panel');
    }

    return response.json();
  }
}

export const dashboardApi = new DashboardApi();
