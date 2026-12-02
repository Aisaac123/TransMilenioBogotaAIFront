import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import { apiFetch, throwForStatus } from './http';
import type {
  MapDataset,
  MapDatasetCreate,
  MapDatasetDetail,
  MapDatasetPatch,
  MapExportKind,
  MapStop,
  MapStopListItem,
  MapStopPatch,
  MapStopUpsert,
} from '../types/maps.types';

export interface StopsQuery {
  bbox?: string;
  zone?: string;
  q?: string;
  is_active?: boolean;
  limit?: number;
  offset?: number;
}

export class MapsApi {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_CONFIG.BASE_URL;
  }

  // ------------------------------------------------------------------
  // Datasets
  // ------------------------------------------------------------------

  async listDatasets(status?: string): Promise<MapDataset[]> {
    const params = status ? `?status=${encodeURIComponent(status)}` : '';
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASETS}${params}`);
    if (!response.ok) {
      await throwForStatus(response, 'Error al listar datasets');
    }
    return response.json();
  }

  async getActiveDataset(): Promise<MapDatasetDetail> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ACTIVE}`);
    if (!response.ok) {
      await throwForStatus(response, 'Error al obtener el dataset activo');
    }
    return response.json();
  }

  async getDataset(id: string): Promise<MapDatasetDetail> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET(id)}`);
    if (!response.ok) {
      await throwForStatus(response, 'Error al obtener el dataset');
    }
    return response.json();
  }

  async createDataset(payload: MapDatasetCreate): Promise<MapDatasetDetail> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASETS}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al crear el dataset');
    }
    return response.json();
  }

  async patchDataset(id: string, payload: MapDatasetPatch): Promise<MapDataset> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al actualizar el dataset');
    }
    return response.json();
  }

  async deleteDataset(id: string): Promise<void> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET(id)}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al eliminar el dataset');
    }
  }

  async duplicateDataset(id: string, name: string): Promise<MapDatasetDetail> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_DUPLICATE(id)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al duplicar el dataset');
    }
    return response.json();
  }

  async activateDataset(id: string): Promise<MapDataset> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ACTIVATE(id)}`, {
      method: 'POST',
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al activar el dataset');
    }
    return response.json();
  }

  async archiveDataset(id: string): Promise<MapDataset> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ARCHIVE(id)}`, {
      method: 'POST',
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al archivar el dataset');
    }
    return response.json();
  }

  // ------------------------------------------------------------------
  // Stops
  // ------------------------------------------------------------------

  async listStops(datasetId: string, query: StopsQuery = {}): Promise<MapStopListItem[]> {
    const params = new URLSearchParams();
    if (query.bbox) params.set('bbox', query.bbox);
    if (query.zone) params.set('zone', query.zone);
    if (query.q) params.set('q', query.q);
    if (query.is_active !== undefined) params.set('is_active', String(query.is_active));
    if (query.limit !== undefined) params.set('limit', String(query.limit));
    if (query.offset !== undefined) params.set('offset', String(query.offset));
    const qs = params.toString();
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_STOPS(datasetId)}${qs ? `?${qs}` : ''}`
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al listar paradas');
    }
    return response.json();
  }

  async createStop(datasetId: string, payload: MapStopUpsert): Promise<MapStop> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_STOPS(datasetId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al crear la parada');
    }
    return response.json();
  }

  async patchStop(stopId: number, payload: MapStopPatch): Promise<MapStop> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_STOP(stopId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al actualizar la parada');
    }
    return response.json();
  }

  async deleteStop(stopId: number, hard = false): Promise<void> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_STOP(stopId)}${hard ? '?hard=true' : ''}`,
      { method: 'DELETE' }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al eliminar la parada');
    }
  }

  // ------------------------------------------------------------------
  // Export (preview síncrono)
  // ------------------------------------------------------------------

  async exportUrl(datasetId: string, kind: MapExportKind): Promise<string> {
    return `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_EXPORT(datasetId, kind)}`;
  }
}

export const mapsApi = new MapsApi();
