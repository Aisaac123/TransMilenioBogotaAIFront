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
