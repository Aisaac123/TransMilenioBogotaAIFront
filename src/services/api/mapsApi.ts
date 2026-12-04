import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import { apiFetch, throwForStatus } from './http';
import type {
  GeoPointRef,
  MapDataset,
  MapDatasetCreate,
  MapDatasetDetail,
  MapDatasetPatch,
  MapDistanceMatrixItem,
  MapDistanceResult,
  MapExportKind,
  MapImportKind,
  MapJob,
  MapJobCreated,
  MapJobReport,
  MapNetworkEdge,
  MapRoadEdge,
  MapRoadEdgeCreate,
  MapRoadNode,
  MapRoadNodeCreate,
  MapRoadPathResult,
  MapStreetSnap,
  MapRouteDraft,
  MapSavedView,
  MapSnapResult,
  MapStop,
  MapStopConnection,
  MapStopListItem,
  MapStopPatch,
  MapStopUpsert,
  MapVirtualEdge,
  MapVirtualEdgeCreate,
  MapZone,
  ZonesGeoJSON,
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

  // ------------------------------------------------------------------
  // Jobs de importación / recompute (Fase 2, §6)
  // ------------------------------------------------------------------

  async importFiles(
    datasetId: string,
    files: File[],
    options: { kind?: MapImportKind; workers?: number; timeout_minutes?: number } = {}
  ): Promise<MapJobCreated> {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    if (options.kind) form.append('kind', options.kind);
    if (options.workers) form.append('workers', String(options.workers));
    if (options.timeout_minutes) form.append('timeout_minutes', String(options.timeout_minutes));
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_IMPORTS(datasetId)}`, {
      method: 'POST',
      body: form,
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al encolar la importación');
    }
    return response.json();
  }

  // ------------------------------------------------------------------
  // Export completo por job (Fase 4): ZIP con todas las entidades.
  // ------------------------------------------------------------------

  async createExportJob(datasetId: string): Promise<MapJobCreated> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_EXPORTS(datasetId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al encolar la exportación');
    }
    return response.json();
  }

  /** Descarga el artefacto del job (export.zip) como Blob autenticado. */
  async downloadJobArtifact(jobId: string): Promise<Blob> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_JOB_DOWNLOAD(jobId)}`);
    if (!response.ok) {
      await throwForStatus(response, 'Error al descargar el export');
    }
    return response.blob();
  }

  async recomputeDataset(datasetId: string): Promise<MapJobCreated> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_RECOMPUTE(datasetId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al encolar el recálculo');
    }
    return response.json();
  }

  async getJob(jobId: string): Promise<MapJob> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_JOB(jobId)}`);
    if (!response.ok) {
      await throwForStatus(response, 'Error al obtener el job');
    }
    return response.json();
  }

  async getJobReport(jobId: string): Promise<MapJobReport> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_JOB_REPORT(jobId)}`);
    if (!response.ok) {
      await throwForStatus(response, 'Error al obtener el reporte del job');
    }
    return response.json();
  }

  async listJobs(datasetId: string, limit = 20): Promise<MapJob[]> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_JOBS(datasetId)}?limit=${limit}`
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al listar los jobs');
    }
    return response.json();
  }

  async cancelJob(jobId: string): Promise<void> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_JOB(jobId)}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al cancelar el job');
    }
  }

  templateUrl(kind: string): string {
    return `${this.baseUrl}${API_ENDPOINTS.MAPS_TEMPLATE(kind)}`;
  }

  /** Descarga la plantilla CSV como Blob (el endpoint exige JWT). */
  async downloadTemplate(kind: string): Promise<Blob> {
    const response = await apiFetch(this.templateUrl(kind));
    if (!response.ok) {
      await throwForStatus(response, 'Error al descargar la plantilla');
    }
    return response.blob();
  }

  // ------------------------------------------------------------------
  // Distancias sobre el grafo vial (§5.3)
  // ------------------------------------------------------------------

  async distance(
    origin: GeoPointRef,
    destination: GeoPointRef,
    datasetId?: string
  ): Promise<MapDistanceResult> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DISTANCE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataset_id: datasetId ?? null, origin, destination }),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al calcular la distancia');
    }
    return response.json();
  }

  async distanceMatrix(pairs: [string, string][], datasetId?: string): Promise<MapDistanceMatrixItem[]> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DISTANCE_MATRIX}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataset_id: datasetId ?? null, pairs, max_pairs: 500 }),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al calcular la matriz de distancias');
    }
    const body = await response.json();
    return body.results;
  }

  async snapToEdge(datasetId: string, lat: number, lon: number): Promise<MapSnapResult> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_SNAP(datasetId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lon }),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al ajustar a la red vial');
    }
    return response.json();
  }

  // ------------------------------------------------------------------
  // Zonas (Fase 3)
  // ------------------------------------------------------------------

  async zonesGeoJSON(datasetId: string): Promise<ZonesGeoJSON> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ZONES(datasetId)}`);
    if (!response.ok) {
      await throwForStatus(response, 'Error al cargar las zonas');
    }
    return response.json();
  }

  async listZones(datasetId: string, kind?: string): Promise<MapZone[]> {
    const qs = kind ? `?kind=${encodeURIComponent(kind)}` : '';
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ZONES_LIST(datasetId)}${qs}`
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al listar las zonas');
    }
    return response.json();
  }

  async createZone(datasetId: string, payload: Partial<MapZone> & { code: string }): Promise<MapZone> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ZONES(datasetId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al crear la zona');
    }
    return response.json();
  }

  async updateZone(
    datasetId: string,
    code: string,
    payload: Partial<MapZone>,
    kind?: string
  ): Promise<MapZone> {
    const qs = kind ? `?kind=${encodeURIComponent(kind)}` : '';
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_ZONE(datasetId, code)}${qs}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al actualizar la zona');
    }
    return response.json();
  }

  async deleteZone(datasetId: string, code: string, kind?: string): Promise<void> {
    const qs = kind ? `?kind=${encodeURIComponent(kind)}` : '';
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_ZONE(datasetId, code)}${qs}`,
      { method: 'DELETE' }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al eliminar la zona');
    }
  }

  // ------------------------------------------------------------------
  // Rutas draft (Fase 3)
  // ------------------------------------------------------------------

  async listRoutes(datasetId: string): Promise<MapRouteDraft[]> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ROUTES(datasetId)}`);
    if (!response.ok) {
      await throwForStatus(response, 'Error al listar las rutas');
    }
    return response.json();
  }

  async createRoute(datasetId: string, name: string, stopKeys: string[]): Promise<MapRouteDraft> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ROUTES(datasetId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, stop_keys: stopKeys }),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al crear la ruta');
    }
    return response.json();
  }

  async patchRoute(
    routeId: number,
    payload: { name?: string; stop_keys?: string[]; is_active?: boolean }
  ): Promise<MapRouteDraft> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_ROUTE(routeId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al actualizar la ruta');
    }
    return response.json();
  }

  async deleteRoute(routeId: number): Promise<void> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_ROUTE(routeId)}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al eliminar la ruta');
    }
  }

  async recomputeRoute(routeId: number): Promise<MapRouteDraft> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_ROUTE_RECOMPUTE(routeId)}`, {
      method: 'POST',
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al recalcular la ruta');
    }
    return response.json();
  }

  // ------------------------------------------------------------------
  // Vistas guardadas (Fase 3)
  // ------------------------------------------------------------------

  async listViews(datasetId: string): Promise<MapSavedView[]> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_VIEWS(datasetId)}`);
    if (!response.ok) {
      await throwForStatus(response, 'Error al listar las vistas');
    }
    return response.json();
  }

  async createView(
    datasetId: string,
    payload: {
      name: string;
      viewport: { center: [number, number]; zoom: number };
      layers?: Record<string, unknown>;
      annotations?: Record<string, unknown>;
      is_default?: boolean;
    }
  ): Promise<MapSavedView> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_VIEWS(datasetId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al guardar la vista');
    }
    return response.json();
  }

  async updateView(
    viewId: string,
    payload: Partial<{
      name: string;
      viewport: { center: [number, number]; zoom: number };
      layers: Record<string, unknown>;
      annotations: Record<string, unknown> | null;
      is_default: boolean;
    }>
  ): Promise<MapSavedView> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_VIEW(viewId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al actualizar la vista');
    }
    return response.json();
  }

  async deleteView(viewId: string): Promise<void> {
    const response = await apiFetch(`${this.baseUrl}${API_ENDPOINTS.MAPS_VIEW(viewId)}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      await throwForStatus(response, 'Error al eliminar la vista');
    }
  }

  // ------------------------------------------------------------------
  // Aristas virtuales
  // ------------------------------------------------------------------

  async listVirtualEdges(datasetId: string): Promise<MapVirtualEdge[]> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_VIRTUAL_EDGES(datasetId)}`
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al listar las aristas virtuales');
    }
    return response.json();
  }

  async deleteVirtualEdge(edgeId: number): Promise<void> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_VIRTUAL_EDGE(edgeId)}`,
      { method: 'DELETE' }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al eliminar la arista virtual');
    }
  }

  async createVirtualEdge(
    datasetId: string,
    payload: MapVirtualEdgeCreate
  ): Promise<void> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_VIRTUAL_EDGES(datasetId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al crear la arista virtual');
    }
  }

  // ------------------------------------------------------------------
  // Red vial y conexiones parada↔red
  // ------------------------------------------------------------------

  async networkEdges(bbox?: string): Promise<MapNetworkEdge[]> {
    const qs = bbox ? `?bbox=${encodeURIComponent(bbox)}` : '';
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_NETWORK_EDGES}${qs}`
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al cargar la red vial');
    }
    return response.json();
  }

  async listConnections(datasetId: string): Promise<MapStopConnection[]> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_CONNECTIONS(datasetId)}`
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al cargar las conexiones');
    }
    return response.json();
  }

  // ------------------------------------------------------------------
  // Malla vial editable del dataset (nodos y aristas viales propias)
  // ------------------------------------------------------------------

  async listRoadNodes(datasetId: string, bbox?: string): Promise<MapRoadNode[]> {
    const qs = bbox ? `?bbox=${encodeURIComponent(bbox)}` : '';
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ROAD_NODES(datasetId)}${qs}`
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al listar los nodos viales');
    }
    return response.json();
  }

  async createRoadNode(datasetId: string, payload: MapRoadNodeCreate): Promise<MapRoadNode> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ROAD_NODES(datasetId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al crear el nodo vial');
    }
    return response.json();
  }

  async deleteRoadNode(datasetId: string, nodeId: number): Promise<void> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_ROAD_NODE(datasetId, nodeId)}`,
      { method: 'DELETE' }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al eliminar el nodo vial');
    }
  }

  async listRoadEdges(datasetId: string, bbox?: string): Promise<MapRoadEdge[]> {
    const qs = bbox ? `?bbox=${encodeURIComponent(bbox)}` : '';
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ROAD_EDGES(datasetId)}${qs}`
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al listar las aristas viales');
    }
    return response.json();
  }

  async createRoadEdge(datasetId: string, payload: MapRoadEdgeCreate): Promise<MapRoadEdge> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ROAD_EDGES(datasetId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al crear la arista vial');
    }
    return response.json();
  }

  /** GeoJSON de las calles reales (malla vial oficial) en el bbox
   * sw_lat,sw_lon,ne_lat,ne_lon — lo consume la capa StreetsLayer.
   * ``zoom`` activa LOD en backend: geometría simplificada ~0.75 px y
   * filtro de vías locales a vista ciudad. */
  async streetsGeoJSON(bbox: string, zoom?: number): Promise<GeoJSON.FeatureCollection> {
    const qs = `bbox=${encodeURIComponent(bbox)}` +
      (zoom != null ? `&zoom=${zoom.toFixed(1)}` : '');
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_STREETS}?${qs}`
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al cargar las calles');
    }
    return response.json();
  }

  /** Proyecta un punto sobre la calle real más cercana (snap de
   * paradas a la geometría visible, no al grafo de paradas). */
  async snapToStreet(lat: number, lon: number, maxM = 120): Promise<MapStreetSnap> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_STREETS_SNAP}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lon, max_m: maxM }),
      }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Sin calle cercana');
    }
    return response.json();
  }

  /** Crea una vía completa desde un trazo dibujado: el backend
   * remuestrea, resuelve extremos y encadena nodos+aristas. */
  async createRoadPath(
    datasetId: string,
    coords: [number, number][],
    spacingM = 45
  ): Promise<MapRoadPathResult> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ROAD_PATH(datasetId)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coords, spacing_m: spacingM }),
      }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al crear la vía');
    }
    return response.json();
  }

  /** Encola el job ``road_import``: vuelca la red vial OSM real en la
   * malla editable del dataset + conecta paradas al nodo más cercano. */
  async importOsmRoadNetwork(datasetId: string): Promise<MapJobCreated> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_DATASET_ROAD_IMPORT_OSM(datasetId)}`,
      { method: 'POST' }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al encolar la importación de red vial');
    }
    return response.json();
  }

  async updateRoadNode(
    datasetId: string,
    nodeId: number,
    patch: { lat?: number; lon?: number; name?: string }
  ): Promise<MapRoadNode> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_ROAD_NODE(datasetId, nodeId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al mover el nodo vial');
    }
    return response.json();
  }

  async deleteRoadEdge(datasetId: string, edgeId: number): Promise<void> {
    const response = await apiFetch(
      `${this.baseUrl}${API_ENDPOINTS.MAPS_ROAD_EDGE(datasetId, edgeId)}`,
      { method: 'DELETE' }
    );
    if (!response.ok) {
      await throwForStatus(response, 'Error al eliminar la arista vial');
    }
  }
}

export const mapsApi = new MapsApi();
