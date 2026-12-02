import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import { apiFetch, throwForStatus } from './http';
import type { ReportRequest } from '../types/reports.types';

export class ReportsApi {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_CONFIG.BASE_URL;
  }

  async generatePdfReport(request: ReportRequest): Promise<Blob> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.REPORTS_PDF}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      }
    );

    if (!response.ok) {
      await throwForStatus(response, 'Error al generar el informe PDF');
    }

    return response.blob();
  }

  async generateExcelReport(request: ReportRequest): Promise<Blob> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.REPORTS_EXCEL}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      }
    );

    if (!response.ok) {
      await throwForStatus(response, 'Error al generar el informe Excel');
    }

    return response.blob();
  }

  async generateHtmlReport(request: ReportRequest): Promise<Blob> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.REPORTS_HTML}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      }
    );

    if (!response.ok) {
      await throwForStatus(response, 'Error al generar el informe HTML');
    }

    return response.blob();
  }
}

export const reportsApi = new ReportsApi();
