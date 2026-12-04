export const API_CONFIG = {
  BASE_URL: import.meta.env.VITE_API_URL || 'http://transmilenio-bogota-ai-alb-1433427114.us-east-1.elb.amazonaws.com/api/v1',
  TIMEOUT: 30000,
} as const;

/** URL WebSocket equivalente a un path de ``API_ENDPOINTS`` (http→ws). */
export const wsUrl = (path: string): string =>
  `${API_CONFIG.BASE_URL.replace(/^http/, 'ws')}${path}`;

export const API_ENDPOINTS = {
  // Auth
  AUTH_REGISTER: '/auth/register',
  AUTH_LOGIN: '/auth/login',
  AUTH_REFRESH: '/auth/refresh',
  AUTH_LOGOUT: '/auth/logout',
  AUTH_ME: '/auth/me',
  AUTH_UPDATE_PROFILE: '/auth/profile',
  AUTH_WS_TICKET: '/auth/ws-ticket',
  
  // Dashboard
  DASHBOARD: '/dashboard',
  
  // History
  HISTORY: '/history',
  HISTORY_DETAIL: (id: string) => `/history/${id}`,
  HISTORY_DELETE: (id: string) => `/history/${id}`,
  
  // Optimization
  OPTIMIZATION_V2: '/optimization/v2',
  OPTIMIZATION_AHP: '/optimization/ahp',
  OPTIMIZATION_STATUS: (id: string) => `/optimization/status/${id}`,
  OPTIMIZATION_CANCEL: (id: string) => `/optimization/cancel/${id}`,
  OPTIMIZATION_RETRAIN: '/optimization/retrain',
  
  // Results
  RESULTS: (id: string) => `/results/${id}`,
  RESULTS_IMPROVEMENT_PROBABILITY: (mode: string, algorithmMode?: string, m = 5) =>
    `/results/improvement-probability?mode=${encodeURIComponent(mode)}&algorithm_mode=${algorithmMode ?? ''}&m=${m}`,
  RESULTS_PARETO: (id: string) => `/results/${id}/pareto`,
  RESULTS_PARETO_HISTORY: (id: string) => `/results/${id}/pareto-history`,
  RESULTS_VISUALIZATION: (id: string, type: string) => `/results/${id}/visualization/${type}`,
  
  // Reports
  REPORTS_PDF: '/reports/pdf',
  REPORTS_EXCEL: '/reports/excel',
  REPORTS_HTML: '/reports/html',
  
  // WebSocket
  WS_LOGS: (id: string) => `/ws/logs/${id}`,
  WS_STATUS: (id: string) => `/ws/status/${id}`,
  WS_EXECUTIONS: '/ws/executions',
  WS_SYSTEM: '/ws/system',

  // System
  SYSTEM_WORKERS: '/system/workers',

  // Maps (editor interactivo de datasets)
  MAPS_DATASETS: '/maps/datasets',
  MAPS_DATASET_ACTIVE: '/maps/datasets/active',
  MAPS_DATASET: (id: string) => `/maps/datasets/${id}`,
  MAPS_DATASET_DUPLICATE: (id: string) => `/maps/datasets/${id}/duplicate`,
  MAPS_DATASET_ACTIVATE: (id: string) => `/maps/datasets/${id}/activate`,
  MAPS_DATASET_ARCHIVE: (id: string) => `/maps/datasets/${id}/archive`,
  MAPS_DATASET_STOPS: (id: string) => `/maps/datasets/${id}/stops`,
  MAPS_DATASET_EXPORT: (id: string, kind: string) => `/maps/datasets/${id}/export/${kind}`,
  MAPS_STOP: (id: number) => `/maps/stops/${id}`,
  MAPS_STOPS_BULK: '/maps/stops/bulk',
  MAPS_DATASET_IMPORTS: (id: string) => `/maps/datasets/${id}/imports`,
  MAPS_DATASET_EXPORTS: (id: string) => `/maps/datasets/${id}/exports`,
  MAPS_DATASET_JOBS: (id: string) => `/maps/datasets/${id}/jobs`,
  MAPS_DATASET_RECOMPUTE: (id: string) => `/maps/datasets/${id}/recompute`,
  MAPS_JOB: (id: string) => `/maps/jobs/${id}`,
  MAPS_JOB_REPORT: (id: string) => `/maps/jobs/${id}/report`,
  MAPS_JOB_DOWNLOAD: (id: string) => `/maps/jobs/${id}/download`,
  MAPS_TEMPLATE: (kind: string) => `/maps/templates/${kind}`,
  MAPS_DISTANCE: '/maps/distance',
  MAPS_DISTANCE_MATRIX: '/maps/distance-matrix',
  MAPS_DATASET_SNAP: (id: string) => `/maps/datasets/${id}/snap`,
  MAPS_DATASET_ZONES: (id: string) => `/maps/datasets/${id}/zones`,
  MAPS_DATASET_ZONES_LIST: (id: string) => `/maps/datasets/${id}/zones/list`,
  MAPS_ZONE: (datasetId: string, code: string) => `/maps/datasets/${datasetId}/zones/${encodeURIComponent(code)}`,
  MAPS_DATASET_ROUTES: (id: string) => `/maps/datasets/${id}/routes`,
  MAPS_ROUTE: (id: number) => `/maps/routes/${id}`,
  MAPS_ROUTE_RECOMPUTE: (id: number) => `/maps/routes/${id}/recompute`,
  MAPS_DATASET_VIEWS: (id: string) => `/maps/datasets/${id}/views`,
  MAPS_VIEW: (id: string) => `/maps/views/${id}`,
  MAPS_DATASET_VIRTUAL_EDGES: (id: string) => `/maps/datasets/${id}/virtual-edges`,
  MAPS_VIRTUAL_EDGE: (id: number) => `/maps/virtual-edges/${id}`,
  MAPS_NETWORK_EDGES: '/maps/network/edges',
  MAPS_STREETS: '/maps/streets',
  MAPS_STREETS_SNAP: '/maps/streets/snap',
  MAPS_DATASET_CONNECTIONS: (id: string) => `/maps/datasets/${id}/connections`,
  MAPS_DATASET_ROAD_NODES: (id: string) => `/maps/datasets/${id}/road-nodes`,
  MAPS_ROAD_NODE: (datasetId: string, nodeId: number) =>
    `/maps/datasets/${datasetId}/road-nodes/${nodeId}`,
  MAPS_DATASET_ROAD_EDGES: (id: string) => `/maps/datasets/${id}/road-edges`,
  MAPS_ROAD_EDGE: (datasetId: string, edgeId: number) =>
    `/maps/datasets/${datasetId}/road-edges/${edgeId}`,
  MAPS_DATASET_ROAD_PATH: (id: string) => `/maps/datasets/${id}/road-path`,
  MAPS_DATASET_ROAD_IMPORT_OSM: (id: string) =>
    `/maps/datasets/${id}/road-network/import-osm`,
} as const;
