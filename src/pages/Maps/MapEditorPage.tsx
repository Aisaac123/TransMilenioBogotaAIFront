import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ActionIcon,
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Menu,
  Modal,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  ArrowLeft,
  Download,
  FileArchive,
  FileSpreadsheet,
  MapPinned,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type L from 'leaflet';
import { apiFetch } from '../../services/api/http';
import { mapsApi } from '../../services/api/mapsApi';
import { useMapDataset } from '../../hooks/useMapDataset';
import { useMapEditor } from '../../hooks/useMapEditor';
import { useMapJobs, useMapLayersData, useMapStops } from '../../hooks/useMapEditorData';
import { useMapConnections, useMapRoadNetwork, useNetworkEdges } from '../../hooks/useMapNetwork';
import type {
  HeatmapConfig,
  MapRoadEdge,
  MapRoadNode,
  MapRouteDraft,
  MapSavedView,
  MapStopConnection,
  MapStopListItem,
  MapVirtualEdge,
} from '../../services/types/maps.types';
import MapCanvas from './editor/MapCanvas';
import MapImportDialog from './MapImportDialog';
import MapExportDialog from './MapExportDialog';
import ToolRail from './editor/ToolRail';
import MapLegend from './editor/MapLegend';
import HeatmapPanel from './editor/HeatmapPanel';
import SavedViewsPanel from './editor/SavedViewsPanel';
import DatasetSettingsPanel from './editor/DatasetSettingsPanel';
import EditorSidePanel from './editor/EditorSidePanel';
import LayerToggles, { type LayerVisibility } from './editor/LayerToggles';
import { STATUS_META } from './mapMeta';

const DEFAULT_LAYERS: LayerVisibility = {
  stops: true,
  network: true,
  connections: true,
  zones: true,
  routes: true,
  virtualEdges: true,
  roadMesh: true,
};

/** Distancia aproximada en metros (haversine) para snap de la tool red. */
const distMeters = (aLat: number, aLon: number, bLat: number, bLon: number) => {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLon = (bLon - aLon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
};

/** Umbral para "casi encima" de un nodo/parada al dibujar la malla. */
const ROAD_SNAP_M = 40;

/** Editor Leaflet del dataset: workspace GIS a pantalla completa (§9). */
const MapEditorPage = () => {
  const { datasetId } = useParams<{ datasetId: string }>();
  const navigate = useNavigate();
  const { dataset, isLoading, error, refresh } = useMapDataset(datasetId ?? null);
  const { stops, isLoading: stopsLoading, error: stopsError, refresh: refreshStops, upsertStop, removeStop } = useMapStops(datasetId ?? null);
  const { jobs, refresh: refreshJobs } = useMapJobs(datasetId ?? null);
  const {
    zones,
    routes,
    virtualEdges,
    refreshLayers,
    refreshVirtualEdges,
    upsertRoute,
    removeRoute,
    removeVirtualEdge,
  } = useMapLayersData(datasetId ?? null);
  const { edges: networkEdges } = useNetworkEdges();
  const { connections } = useMapConnections(datasetId ?? null);
  const road = useMapRoadNetwork(datasetId ?? null);
  const roadNodes = road.nodes;
  const roadEdges = road.edges;
  const refreshRoad = road.refresh;
  const [roadPending, setRoadPending] = useState<{
    key: string;
    lat: number;
    lon: number;
  } | null>(null);
  const editor = useMapEditor(datasetId ?? null);
  const [layers, setLayers] = useState<LayerVisibility>(DEFAULT_LAYERS);

  // Cuando un job de recálculo termina, las distancias de las rutas
  // draft cambiaron en BD — refrescar solo esa capa.
  const jobStatusesRef = useRef<Map<string, string>>(new Map());
  useEffect(() => {
    for (const job of jobs) {
      const prev = jobStatusesRef.current.get(job.id);
      jobStatusesRef.current.set(job.id, job.status);
      if (
        job.kind === 'recompute' &&
        prev &&
        (prev === 'pending' || prev === 'running') &&
        job.status === 'completed'
      ) {
        void refreshLayers();
        void refresh();
      }
    }
  }, [jobs, refreshLayers, refresh]);

  const [selectedStop, setSelectedStop] = useState<MapStopListItem | null>(null);
  const [importOpened, setImportOpened] = useState(false);
  const [exportOpened, setExportOpened] = useState(false);
  const [recomputing, setRecomputing] = useState(false);
  const [routeName, setRouteName] = useState('');
  const [routeSaveOpen, setRouteSaveOpen] = useState(false);
  const [savingRoute, setSavingRoute] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  const onImported = useCallback(() => {
    void refreshStops();
    void refresh();
    void refreshJobs();
    // El import puede tocar zonas/rutas/aristas/malla — refresh completo
    // de capas es legítimo aquí (cambio masivo, no puntual).
    refreshLayers();
    void refreshRoad();
  }, [refreshStops, refresh, refreshJobs, refreshLayers, refreshRoad]);

  const recompute = async () => {
    if (!datasetId) return;
    setRecomputing(true);
    try {
      await mapsApi.recomputeDataset(datasetId);
      notifications.show({ color: 'blue', message: 'Recálculo encolado' });
      void refreshJobs();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al recalcular',
      });
    } finally {
      setRecomputing(false);
    }
  };

  const downloadExport = (kind: 'stops' | 'demands' | 'demands_detail') => {
    if (!datasetId) return;
    const a = document.createElement('a');
    // El endpoint exige JWT: la descarga pasa por fetch + blob.
    void (async () => {
      const url = await mapsApi.exportUrl(datasetId, kind);
      const res = await apiFetch(url);
      if (!res.ok) {
        notifications.show({ color: 'red', message: 'Error al exportar' });
        return;
      }
      const blob = await res.blob();
      const obj = URL.createObjectURL(blob);
      a.href = obj;
      a.download = `${kind}.csv`;
      a.click();
      URL.revokeObjectURL(obj);
    })();
  };

  const deleteStop = useCallback(async (stop: MapStopListItem) => {
    try {
      await mapsApi.deleteStop(stop.id);
      notifications.show({ color: 'green', message: `Parada "${stop.name}" eliminada` });
      setSelectedStop((cur) => (cur?.id === stop.id ? null : cur));
      removeStop(stop.id);
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al eliminar',
      });
    }
  }, [removeStop, refresh]);

  const deleteVirtualEdge = useCallback(async (edge: MapVirtualEdge) => {
    if (!window.confirm(`¿Quitar la arista virtual ${edge.stop_key_a} ↔ ${edge.stop_key_b}?`)) return;
    try {
      await mapsApi.deleteVirtualEdge(edge.id);
      notifications.show({ color: 'green', message: 'Arista virtual eliminada' });
      removeVirtualEdge(edge.id);
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al eliminar la arista',
      });
    }
  }, [removeVirtualEdge, refresh]);

  /** Crea arista virtual parada→nodo desde el popup de una conexión:
   * engancha la parada a la malla vial en el grafo exportado al GA. */
  const createVirtualEdgeFromConnectionLine = useCallback(async (c: MapStopConnection) => {
    if (!datasetId || c.node_id == null) return;
    try {
      await mapsApi.createVirtualEdge(datasetId, {
        stop_key_a: c.stop_key,
        stop_key_b: c.node_id,
      });
      notifications.show({ color: 'green', message: `Parada ${c.stop_key} conectada al nodo ${c.node_id}` });
      void refreshVirtualEdges();
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al crear la arista',
      });
    }
  }, [datasetId, refreshVirtualEdges, refresh]);

  /** Guarda el último par medido como arista virtual stop↔stop. */
  const createVirtualEdgeFromConnection = useCallback(async () => {
    const pair = editor.connectionPair;
    if (!pair || !datasetId) return;
    try {
      await mapsApi.createVirtualEdge(datasetId, {
        stop_key_a: pair.aKey,
        stop_key_b: pair.bKey,
        weight_km: pair.networkKm ?? undefined,
      });
      notifications.show({ color: 'green', message: 'Arista virtual creada' });
      void refreshVirtualEdges();
      void refresh();
      editor.resetConnection();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al crear la arista',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasetId, refreshVirtualEdges, refresh, editor.connectionPair]);

  /** Extremo de arista vial en el click: nodo vial cercano → parada
   * cercana → crea un nodo vial nuevo en el punto exacto. */
  const resolveRoadEndpoint = useCallback(async (
    lat: number,
    lon: number
  ): Promise<{ key: string; lat: number; lon: number } | null> => {
    if (!datasetId) return null;
    let bestNode: { key: string; lat: number; lon: number; d: number } | null = null;
    for (const n of roadNodes) {
      const d = distMeters(lat, lon, n.lat, n.lon);
      if (d <= ROAD_SNAP_M && (!bestNode || d < bestNode.d)) {
        bestNode = { key: n.node_key, lat: n.lat, lon: n.lon, d };
      }
    }
    if (bestNode) {
      return { key: bestNode.key, lat: bestNode.lat, lon: bestNode.lon };
    }
    let bestStop: { key: string; lat: number; lon: number; d: number } | null = null;
    for (const s of stops) {
      const d = distMeters(lat, lon, s.lat, s.lon);
      if (d <= ROAD_SNAP_M && (!bestStop || d < bestStop.d)) {
        bestStop = { key: s.stop_key, lat: s.lat, lon: s.lon, d };
      }
    }
    if (bestStop) {
      return { key: bestStop.key, lat: bestStop.lat, lon: bestStop.lon };
    }
    try {
      const node = await mapsApi.createRoadNode(datasetId, { lat, lon });
      void refreshRoad();
      return { key: node.node_key, lat: node.lat, lon: node.lon };
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al crear el nodo vial',
      });
      return null;
    }
  }, [datasetId, roadNodes, stops, refreshRoad]);

  /** Tool "red": 1er click fija extremo A (crea nodo si no hay cerca),
   * 2º click crea la arista vial entre ambos. */
  const handleRoadClick = useCallback(async (lat: number, lon: number) => {
    const endpoint = await resolveRoadEndpoint(lat, lon);
    if (!endpoint || !datasetId) return;
    if (!roadPending) {
      setRoadPending(endpoint);
      notifications.show({
        color: 'blue',
        message: `Extremo ${endpoint.key} fijado — click en el segundo punto para crear la arista`,
      });
      return;
    }
    if (roadPending.key === endpoint.key) {
      setRoadPending(null);
      return;
    }
    try {
      await mapsApi.createRoadEdge(datasetId, {
        a_key: roadPending.key,
        b_key: endpoint.key,
      });
      notifications.show({ color: 'green', message: 'Arista vial creada' });
      setRoadPending(null);
      void refreshRoad();
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al crear la arista vial',
      });
    }
  }, [resolveRoadEndpoint, datasetId, roadPending, refreshRoad, refresh]);

  const deleteRoadNode = useCallback(async (node: MapRoadNode) => {
    if (!datasetId) return;
    if (!window.confirm(`¿Eliminar el nodo vial ${node.node_key} y sus aristas?`)) return;
    try {
      await mapsApi.deleteRoadNode(datasetId, node.id);
      notifications.show({ color: 'green', message: 'Nodo vial eliminado' });
      void refreshRoad();
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al eliminar el nodo',
      });
    }
  }, [datasetId, refreshRoad, refresh]);

  const deleteRoadEdge = useCallback(async (edge: MapRoadEdge) => {
    if (!datasetId) return;
    if (!window.confirm(`¿Quitar la arista vial ${edge.a_key} ↔ ${edge.b_key}?`)) return;
    try {
      await mapsApi.deleteRoadEdge(datasetId, edge.id);
      notifications.show({ color: 'green', message: 'Arista vial eliminada' });
      void refreshRoad();
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al eliminar la arista',
      });
    }
  }, [datasetId, refreshRoad, refresh]);

  const { tool: activeTool, handleStopClick: editorStopClick, distance: editorDistance, handleMapClick: editorMapClick } = editor;
  const handleStopClick = useCallback((stop: MapStopListItem) => {
    if (activeTool === 'connect' && editorDistance.isLoading) return;
    void editorStopClick(stop, {
      onSelect: setSelectedStop,
      onDelete: deleteStop,
    });
  }, [activeTool, editorDistance.isLoading, editorStopClick, deleteStop]);

  const handleMapClick = useCallback((lat: number, lon: number) => {
    if (!datasetId) return;
    if (editor.tool === 'road') {
      void handleRoadClick(lat, lon);
      return;
    }
    void editorMapClick(lat, lon, {
      createStop: (payload) => mapsApi.createStop(datasetId, payload),
      onCreated: (created) => {
        // Mutación local: refetchear las ~8k paradas por cada punto
        // nuevo recargaba el mapa completo (flicker).
        if (created) {
          upsertStop(created as MapStopListItem);
          setSelectedStop(created as MapStopListItem);
        }
        void refresh();
        notifications.show({ color: 'green', message: 'Parada creada — edítala en el panel' });
      },
    });
  }, [datasetId, editor.tool, handleRoadClick, editorMapClick, upsertStop, refresh]);

  const toolHint = (() => {
    if (editor.tool === 'connect') {
      return editor.connectFirst
        ? 'Ahora haz click en la parada destino'
        : 'Haz click en la parada origen para medir la distancia por la red';
    }
    if (editor.tool === 'add') {
      return 'Click en el mapa para crear una parada (se ajusta a la red vial)';
    }
    if (editor.tool === 'route') {
      return editor.routeDraft
        ? `${editor.routeDraft.stopKeys.length} paradas — click en otra para añadir, en la última para deshacer`
        : 'Click en las paradas en orden para dibujar la ruta';
    }
    if (editor.tool === 'road') {
      return roadPending
        ? `Extremo ${roadPending.key} fijado — click en el segundo punto (mismo punto cancela)`
        : 'Click para fijar un extremo: cerca de nodo/parada los usa, si no crea un nodo vial';
    }
    if (editor.tool === 'delete') {
      return 'Click en una parada para eliminarla · las aristas se quitan desde su popup';
    }
    return 'Click en una parada para inspeccionarla';
  })();

  const saveRoute = async () => {
    if (!routeName.trim()) return;
    setSavingRoute(true);
    try {
      const route = await editor.saveRouteDraft(routeName.trim());
      if (route) {
        notifications.show({ color: 'green', message: `Ruta "${route.name}" guardada` });
        setRouteSaveOpen(false);
        setRouteName('');
        // La ruta creada ya viene en la respuesta: upsert local, sin
        // refetchear zonas/rutas/aristas (eso recargaba el mapa entero).
        upsertRoute(route);
        void refresh();
      }
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al guardar la ruta',
      });
    } finally {
      setSavingRoute(false);
    }
  };

  const deleteRoute = useCallback(async (route: MapRouteDraft) => {
    if (!window.confirm(`¿Eliminar la ruta "${route.name}"?`)) return;
    try {
      await mapsApi.deleteRoute(route.id);
      notifications.show({ color: 'green', message: `Ruta "${route.name}" eliminada` });
      removeRoute(route.id);
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al eliminar la ruta',
      });
    }
  }, [removeRoute, refresh]);

  const recomputeRoute = useCallback(async (route: MapRouteDraft) => {
    try {
      const updated = await mapsApi.recomputeRoute(route.id);
      upsertRoute(updated);
      notifications.show({ color: 'green', message: `Ruta "${route.name}" recalculada` });
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al recalcular la ruta',
      });
    }
  }, [upsertRoute, refresh]);

  /** Restaura capas de la vista (heatmap) — el viewport ya lo hizo el panel. */
  const applyViewLayers = useCallback((view: MapSavedView) => {
    const heat = (view.layers_json as { heatmap?: HeatmapConfig | null }).heatmap;
    if (heat && typeof heat === 'object' && 'variable' in heat) {
      editor.setHeatmap(heat);
      editor.setHeatmapOn(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.setHeatmap, editor.setHeatmapOn]);

  /** Punto del extremo pendiente cuando aún no existe como nodo —
   * memoizado: un objeto literal nuevo en cada render rompería el
   * memo de RoadEditLayer. */
  const roadPendingPoint = useMemo(() => {
    if (!roadPending) return null;
    if (roadNodes.some((n) => n.node_key === roadPending.key)) return null;
    return { lat: roadPending.lat, lon: roadPending.lon };
  }, [roadPending, roadNodes]);

  /** Estado de capas que se persiste con cada vista guardada. */
  const currentLayers = {
    heatmap: editor.heatmapOn ? editor.heatmap : null,
    tool: editor.tool,
  };

  // Solo el PRIMER load bloquea: refresh() se llama tras CADA mutación
  // (crear/borrar parada, ruta, arista…) y si isLoading desmontara el
  // árbol, el mapa entero se destruía y recreaba — "la recarga completa".
  if (isLoading && !dataset) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  if (error || !dataset) {
    return (
      <Stack gap="md">
        <Button
          variant="subtle"
          leftSection={<ArrowLeft size={16} />}
          onClick={() => navigate('/mapas')}
          style={{ alignSelf: 'flex-start' }}
        >
          Volver a datasets
        </Button>
        <Text c="red">{error ?? 'Dataset no encontrado'}</Text>
      </Stack>
    );
  }

  const stats = dataset.stats_json ?? {};
  const status = STATUS_META[dataset.status] ?? STATUS_META.draft;
  const stopCount = stats.active_stops ?? stats.stops ?? stops.length;
  const zoneCount = stats.zones ?? zones?.features?.length ?? 0;

  return (
    <div className="map-workspace">
      {/* ── Header del workspace ─────────────────────────────────── */}
      <header className="map-ws-header">
        <Tooltip label="Volver a datasets" position="bottom" withArrow>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="lg"
            radius="md"
            onClick={() => navigate('/mapas')}
            aria-label="Volver a datasets"
          >
            <ArrowLeft size={17} />
          </ActionIcon>
        </Tooltip>

        <div className="ws-ds-id">
          <div className="ws-ds-icon">
            <MapPinned size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="ws-ds-name">{dataset.name}</div>
            <div className="ws-ds-meta">
              <Badge color={status.color} variant="light" size="sm">
                {status.label}
              </Badge>
              {dataset.status === 'active' && (
                <Badge color="green" variant="filled" size="sm">
                  En uso por el GA
                </Badge>
              )}
              <Text size="xs" c="dimmed">
                rev {dataset.revision}
                {dataset.description ? ` · ${dataset.description}` : ''}
              </Text>
            </div>
          </div>
        </div>

        <div className="ws-stats">
          <div className="ws-stat">
            <b>{stopCount.toLocaleString('es-CO')}</b>
            <span>Paradas</span>
          </div>
          <div className="ws-stat">
            <b>{(stats.demands ?? 0).toLocaleString('es-CO')}</b>
            <span>Demandas</span>
          </div>
          <div className="ws-stat">
            <b>{zoneCount.toLocaleString('es-CO')}</b>
            <span>Zonas</span>
          </div>
          <div className="ws-stat">
            <b>{routes.length}</b>
            <span>Rutas</span>
          </div>
          <div className="ws-stat">
            <b>{virtualEdges.length}</b>
            <span>Aristas</span>
          </div>
          <div className="ws-stat">
            <b>{(stats.road_nodes ?? road.nodes.length) + (stats.road_edges ?? road.edges.length)}</b>
            <span>Malla vial</span>
          </div>
        </div>

        <div className="ws-actions">
          <DatasetSettingsPanel dataset={dataset} onSaved={() => void refresh()} />
          <Button
            variant="light"
            size="sm"
            leftSection={<Upload size={15} />}
            onClick={() => setImportOpened(true)}
          >
            Importar
          </Button>
          <Button
            variant="light"
            size="sm"
            leftSection={<RefreshCw size={15} />}
            loading={recomputing}
            onClick={() => void recompute()}
          >
            Recalcular
          </Button>
          <Menu shadow="md" width={220} position="bottom-end">
            <Menu.Target>
              <Button
                variant="filled"
                size="sm"
                leftSection={<Download size={15} />}
                rightSection={<FileArchive size={13} style={{ opacity: 0.7 }} />}
              >
                Exportar
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Label>CSV rápido</Menu.Label>
              {(
                [
                  ['stops', 'Paradas'],
                  ['demands', 'Demanda agregada'],
                  ['demands_detail', 'Demanda por ruta'],
                ] as const
              ).map(([kind, label]) => (
                <Menu.Item
                  key={kind}
                  leftSection={<FileSpreadsheet size={14} />}
                  onClick={() => downloadExport(kind)}
                >
                  {label}.csv
                </Menu.Item>
              ))}
              <Menu.Divider />
              <Menu.Item
                leftSection={<FileArchive size={14} />}
                onClick={() => setExportOpened(true)}
              >
                ZIP completo (todas las entidades)
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </div>
      </header>

      {/* ── Stage: mapa + panel lateral ──────────────────────────── */}
      <div className="map-stage-wrap">
        <div className="map-stage">
          {/* Solo el PRIMER load bloquea: un refreshStops posterior
              (importar, inspector) no debe desmontar el mapa entero. */}
          {stopsLoading && stops.length === 0 && !stopsError ? (
            <Center h="100%">
              <Loader />
            </Center>
          ) : (
            <>
            <MapCanvas
              stops={stops}
              heatmapConfig={editor.heatmapOn ? editor.heatmap : null}
              selectedStopId={selectedStop?.id ?? null}
              connectFirstId={editor.connectFirst?.id ?? null}
              connection={editor.connection}
              routeDraft={editor.routeDraft}
              zones={zones}
              routes={routes}
              virtualEdges={virtualEdges}
              roadNodes={roadNodes}
              roadEdges={roadEdges}
              roadPendingKey={roadPending?.key ?? null}
              roadPendingPoint={roadPendingPoint}
              networkEdges={networkEdges}
              connections={connections}
              layers={layers}
              mapClickEnabled={editor.tool === 'add' || editor.tool === 'road'}
              onMapClick={handleMapClick}
              onStopClick={handleStopClick}
              onDeleteEdge={deleteVirtualEdge}
              onDeleteRoute={deleteRoute}
              onRecomputeRoute={recomputeRoute}
              onDeleteRoadNode={deleteRoadNode}
              onDeleteRoadEdge={deleteRoadEdge}
              onCreateConnectionEdge={createVirtualEdgeFromConnectionLine}
              mapRef={mapRef}
            />
            {stopsError ? (
              <Center style={{ position: 'absolute', inset: 0, zIndex: 400, pointerEvents: 'none' }}>
                <div className="map-glass" style={{ pointerEvents: 'auto', maxWidth: 380, padding: '20px 24px', borderRadius: 12, textAlign: 'center' }}>
                  <Text size="sm" fw={600} mb={4} c="red">
                    No se pudieron cargar las paradas
                  </Text>
                  <Text size="xs" c="dimmed" mb="md">
                    {stopsError}
                  </Text>
                  <Button size="sm" variant="light" onClick={() => void refreshStops()}>
                    Reintentar
                  </Button>
                </div>
              </Center>
            ) : stops.length === 0 && (
              <Center style={{ position: 'absolute', inset: 0, zIndex: 400, pointerEvents: 'none' }}>
                <div className="map-glass" style={{ pointerEvents: 'auto', maxWidth: 380, padding: '20px 24px', borderRadius: 12, textAlign: 'center' }}>
                  <MapPinned size={28} style={{ marginBottom: 8, opacity: 0.7 }} />
                  <Text size="sm" fw={600} mb={4}>
                    Este mapa aún no tiene datos
                  </Text>
                  <Text size="xs" c="dimmed" mb="md">
                    Importa paradas, demanda y zonas desde el botón Importar,
                    o crea una parada con la herramienta + del panel lateral.
                  </Text>
                  <Button size="sm" leftSection={<Upload size={14} />} onClick={() => setImportOpened(true)}>
                    Importar datos
                  </Button>
                </div>
              </Center>
            )}
            </>
          )}

          <ToolRail
            tool={editor.tool}
            onToolChange={(t) => {
              editor.selectTool(t);
              if (t !== 'road') setRoadPending(null);
            }}
            heatmapOn={editor.heatmapOn}
            onToggleHeatmap={() => editor.setHeatmapOn(!editor.heatmapOn)}
          />

          {datasetId && (
            <div className="map-float map-float--views">
              <LayerToggles value={layers} onChange={setLayers} />
              <SavedViewsPanel
                datasetId={datasetId}
                mapRef={mapRef}
                layers={currentLayers}
                onApplied={applyViewLayers}
              />
              {editor.heatmapOn && (
                <HeatmapPanel
                  stops={stops}
                  config={editor.heatmap}
                  onChange={editor.setHeatmap}
                />
              )}
            </div>
          )}

          <MapLegend />

          <div className="map-float map-float--hint map-glass">
            <Text size="xs" c="dimmed" style={{ flex: 1, minWidth: 0 }}>
              {toolHint}
            </Text>
            {editor.routeDraft && (
              <Group gap={6} wrap="nowrap">
                <Badge size="sm" variant="light" color="green">
                  {editor.routeDraft.stopKeys.length} paradas
                </Badge>
                <Button
                  size="compact-xs"
                  color="green"
                  onClick={() => setRouteSaveOpen(true)}
                  disabled={editor.routeDraft.stopKeys.length < 2}
                >
                  Guardar ruta
                </Button>
                <Button
                  size="compact-xs"
                  variant="subtle"
                  color="gray"
                  onClick={editor.clearRouteDraft}
                >
                  Descartar
                </Button>
              </Group>
            )}
          </div>
        </div>

        <EditorSidePanel
          selectedStop={selectedStop}
          onCloseInspector={() => setSelectedStop(null)}
          onInspectorSaved={(updated) => {
            // Mutación local: refetchear las ~8k paradas por cada
            // guardado del inspector recargaba el mapa completo.
            upsertStop(updated);
            setSelectedStop(updated);
            void refresh();
          }}
          onInspectorDeleted={() => {
            if (selectedStop) removeStop(selectedStop.id);
            void refresh();
            setSelectedStop(null);
          }}
          connectFirst={editor.connectFirst}
          connectionPair={editor.connectionPair}
          onCreateVirtualEdge={() => void createVirtualEdgeFromConnection()}
          distanceResult={editor.distance.result}
          distanceLoading={editor.distance.isLoading}
          onResetConnection={editor.resetConnection}
          jobs={jobs}
        />
      </div>

      {datasetId && (
        <MapImportDialog
          opened={importOpened}
          onClose={() => setImportOpened(false)}
          datasetId={datasetId}
          onImported={onImported}
        />
      )}
      {datasetId && dataset && (
        <MapExportDialog
          opened={exportOpened}
          onClose={() => setExportOpened(false)}
          datasetId={datasetId}
          datasetName={dataset.name}
        />
      )}

      <Modal
        opened={routeSaveOpen}
        onClose={() => setRouteSaveOpen(false)}
        title="Guardar ruta draft"
        size="sm"
      >
        <Stack gap="sm">
          <Text size="sm" c="dimmed">
            {editor.routeDraft?.stopKeys.length ?? 0} paradas en la secuencia.
            La distancia por la red se recalcula al guardar.
          </Text>
          <TextInput
            label="Nombre de la ruta"
            placeholder="p.ej. Corredor Chapinero"
            value={routeName}
            onChange={(e) => setRouteName(e.currentTarget.value)}
          />
          <Group justify="flex-end">
            <Button variant="light" onClick={() => setRouteSaveOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void saveRoute()} loading={savingRoute} disabled={!routeName.trim()}>
              Guardar
            </Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  );
};

export default MapEditorPage;
