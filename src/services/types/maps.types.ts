/** Tipos del editor interactivo de mapas (backend /maps/*). */

export type DatasetStatus = 'draft' | 'active' | 'frozen' | 'archived';
export type DatasetSource = 'manual' | 'etl_import' | 'duplicate' | 'upload';
export type DemandMode = 'real' | 'synthetic' | 'blend';

export interface DatasetStats {
  stops: number;
  active_stops: number;
  demands: number;
  zones: number;
  households: number;
  active_routes: number;
  road_nodes: number;
  road_edges: number;
}

export interface MapDataset {
  id: string;
  name: string;
  description: string | null;
  status: DatasetStatus;
  source: DatasetSource;
  parent_dataset_id: string | null;
  revision: number;
  content_version: number;
  import_workers: number;
  export_workers: number;
  demand_mode: DemandMode;
  synthetic_weight: number;
  stats_json: Partial<DatasetStats>;
  created_by: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface MapDatasetDetail extends MapDataset {
  stats: DatasetStats;
  counts: Record<string, number>;
}

export interface MapDatasetCreate {
  name: string;
  description?: string;
  from_dataset_id?: string;
}

export interface MapDatasetPatch {
  name?: string;
  description?: string;
  import_workers?: number;
  export_workers?: number;
  demand_mode?: DemandMode;
  synthetic_weight?: number;
}

export interface MapStopAttrs {
  [key: string]: number;
}

export interface MapStop {
  id: number;
  dataset_id: string;
  stop_key: string;
  external_id: string | null;
  name: string;
  lat: number;
  lon: number;
  zone_id: string | null;
  stratum: number | null;
  demand: number;
  attrs: Record<string, unknown>;
  is_active: boolean;
  reachable: boolean | null;
  geom_note: string | null;
}

export interface MapStopListItem {
  id: number;
  stop_key: string;
  name: string;
  lat: number;
  lon: number;
  demand: number;
  stratum: number | null;
  zone_id: string | null;
  is_active: boolean;
  attrs: Record<string, unknown>;
}

export interface MapStopUpsert {
  stop_key?: string;
  external_id?: string;
  name: string;
  lat: number;
  lon: number;
  zone_id?: string;
  stratum?: number;
  demand?: number;
  attrs?: MapStopAttrs;
}

export interface MapStopPatch {
  name?: string;
  lat?: number;
  lon?: number;
  zone_id?: string;
  stratum?: number;
  demand?: number;
  attrs?: MapStopAttrs;
  is_active?: boolean;
  geom_note?: string;
}

export type MapExportKind = 'stops' | 'demands' | 'demands_detail';

// ---------------------------------------------------------------------------
// Jobs del pipeline de importación/exportación (Fase 2, §5.3/§6)
// ---------------------------------------------------------------------------

export type MapJobKind = 'import' | 'export' | 'recompute' | 'road_import';
export type MapJobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
export type MapImportKind =
  | 'stops'
  | 'demands'
  | 'demands_detail'
  | 'zones'
  | 'od_matrix'
  | 'households'
  | 'routes'
  | 'virtual_edges'
  | 'road_nodes'
  | 'road_edges';

export interface MapJobFile {
  filename: string;
  kind: string;
  path?: string;
}

export interface MapJobFileResult {
  filename: string;
  kind: string;
  status: 'completed' | 'failed';
  rows_ok?: number;
  rows_error?: number;
  error?: string;
  inserted?: number;
  updated?: number;
  skipped?: number;
  aggregate_applied?: number;
  detail_written?: number;
  detail_skipped?: number;
  demands_recomputed?: number;
  written?: number;
  notes?: string[];
  errors?: string[];
}

export interface MapJob {
  id: string;
  dataset_id: string;
  kind: MapJobKind;
  status: MapJobStatus;
  files_json: MapJobFile[] | null;
  workers: number;
  timeout_minutes: number;
  progress: number;
  stage: string | null;
  result_json: { files?: MapJobFileResult[]; [key: string]: unknown } | null;
  error: string | null;
  created_at: string | null;
  started_at: string | null;
  finished_at: string | null;
}

export interface MapJobReport {
  files: MapJobFileResult[];
  [key: string]: unknown;
}

export interface MapJobCreated {
  job_id: string;
  status: MapJobStatus;
}

// ---------------------------------------------------------------------------
// Distancias sobre el grafo vial (Fase 2, §5.3)
// ---------------------------------------------------------------------------

export interface GeoPointRef {
  lat?: number;
  lon?: number;
  stop_key?: string;
}

export interface MapDistanceResult {
  network_km: number | null;
  straight_km: number | null;
  path: string[] | null;
  /** coords [lat, lon] del recorrido real por la red (si hay path). */
  path_coords?: [number, number][] | null;
  snapped: boolean;
}

/** Segmento de la red vial del grafo GA (coords de ambos extremos). */
export interface MapNetworkEdge {
  a_lat: number;
  a_lon: number;
  b_lat: number;
  b_lon: number;
}

/** Conexión de una parada activa al nodo de red más cercano. */
export interface MapStopConnection {
  stop_key: string;
  lat: number;
  lon: number;
  on_network: boolean;
  node_id: string | null;
  node_lat: number | null;
  node_lon: number | null;
  dist_m: number | null;
}

export interface MapSnapResult {
  lat: number;
  lon: number;
  edge_id: string | null;
  dist_to_edge_m: number;
  snapped: boolean;
}

export interface MapDistanceMatrixItem {
  a: string;
  b: string;
  network_km: number | null;
  straight_km: number | null;
}

// ---------------------------------------------------------------------------
// Heatmap por variable definida por el usuario (§9.3)
// ---------------------------------------------------------------------------

export type HeatMode = 'point' | 'grid'; // 'zone' llega con zonas (Fase 3)
export type HeatAggregation = 'sum' | 'avg' | 'count';
export type HeatNormalize = 'linear' | 'sqrt' | 'log';
export type HeatGradient = 'viridis' | 'inferno' | 'magma' | 'turbo' | 'mono';

export interface HeatmapConfig {
  variable: string; // 'demand' | 'stratum' | 'attrs.<key>'
  mode: HeatMode;
  aggregation: HeatAggregation;
  cellMeters: number; // solo modo grid
  radius: number;
  blur: number;
  opacity: number;
  gradient: HeatGradient;
  normalize: HeatNormalize;
}

// ---------------------------------------------------------------------------
// Zonas / rutas draft / vistas / aristas virtuales (Fase 3)
// ---------------------------------------------------------------------------

export type ZoneKind = 'upz' | 'comuna' | 'zone';

export interface MapZone {
  id: number;
  dataset_id: string;
  code: string;
  kind: ZoneKind;
  name: string | null;
  loc_code: string | null;
  stratum_mean: number | null;
  stratum_median: number | null;
  stratum_mode: number | null;
  stratum_min: number | null;
  stratum_max: number | null;
  stratum_count: number | null;
  population: number | null;
}

export interface ZoneFeature {
  type: 'Feature';
  geometry: { type: string; coordinates: unknown };
  properties: {
    code: string;
    kind: ZoneKind;
    name: string | null;
    loc_code: string | null;
    stratum_mean: number | null;
    population: number | null;
  };
}

export interface ZonesGeoJSON {
  type: 'FeatureCollection';
  features: ZoneFeature[];
}

export interface MapRouteDraft {
  id: number;
  dataset_id: string;
  name: string;
  stop_keys: string[];
  geom_geojson: { type: string; coordinates: number[][] } | null;
  total_distance_km: number | null;
  is_active: boolean;
}

export interface MapSavedView {
  id: string;
  dataset_id: string;
  name: string;
  viewport_json: { center: [number, number]; zoom: number } & Record<string, unknown>;
  layers_json: Record<string, unknown>;
  annotations_json: Record<string, unknown> | null;
  is_default: boolean;
  created_by: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface MapVirtualEdge {
  id: number;
  stop_key_a: string;
  stop_key_b: string;
  weight_km: number | null;
  a_lat: number | null;
  a_lon: number | null;
  b_lat: number | null;
  b_lon: number | null;
}

export interface MapVirtualEdgeCreate {
  stop_key_a: string;
  stop_key_b: string;
  weight_km?: number;
}

// ---------------------------------------------------------------------------
// Malla vial editable del dataset (road nodes/edges)
// ---------------------------------------------------------------------------

/** Nodo vial propio del dataset — extremo válido de aristas viales. */
export interface MapRoadNode {
  id: number;
  node_key: string;
  name: string | null;
  lat: number;
  lon: number;
  is_active: boolean;
}

export interface MapRoadNodeCreate {
  lat: number;
  lon: number;
  name?: string;
}

/** Arista vial propia del dataset. Los extremos (`a_key`/`b_key`) son
 * node_key vial, stop_key de parada o id de nodo de la red base; el
 * backend devuelve las coords resueltas para dibujar. */
export interface MapRoadEdge {
  id: number;
  a_key: string;
  b_key: string;
  weight_km: number | null;
  name: string | null;
  is_active: boolean;
  a_lat: number | null;
  a_lon: number | null;
  b_lat: number | null;
  b_lon: number | null;
}

export interface MapRoadEdgeCreate {
  a_key: string;
  b_key: string;
  weight_km?: number;
  name?: string;
}

/** Resultado del snap a la geometría real de la calle (malla vial). */
export interface MapStreetSnap {
  lat: number;
  lon: number;
  dist_m: number;
  name: string | null;
  kind: string | null;
}

/** Resultado de POST /road-path: vía dibujada → cadena nodos+aristas. */
export interface MapRoadPathResult {
  points: number;
  nodes_created: number;
  edges_created: number;
  node_keys: string[];
}
