import { useCallback, useEffect, useRef, useState } from 'react';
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
  Waypoints,
} from 'lucide-react';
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
import MapCanvas, { type EditorMapHandle } from './editor/MapCanvas';
import MapImportDialog from './MapImportDialog';
import MapExportDialog from './MapExportDialog';
import ToolRail from './editor/ToolRail';
import MapLegend from './editor/MapLegend';
import HeatmapPanel from './editor/HeatmapPanel';
import SavedViewsPanel from './editor/SavedViewsPanel';
import DatasetSettingsPanel from './editor/DatasetSettingsPanel';
import EditorSidePanel from './editor/EditorSidePanel';
import LayerToggles, { type LayerVisibility } from './editor/LayerToggles';
import ConfirmDialog, { type ConfirmDialogState } from './editor/ConfirmDialog';
import { STATUS_META } from './mapMeta';

const DEFAULT_LAYERS: LayerVisibility = {
  stops: true,
  streets: true,
  satellite: false,
  network: false,
  // Las conexiones parada→nodo son ruido visual (casi rutas) — la tool
  // "connect" ya muestra el recorrido; la capa queda disponible pero off.
  connections: false,
  zones: true,
  routes: true,
  virtualEdges: true,
  // La malla vial pesa (~95k aristas tras importar OSM): apagada por
  // defecto — se enciende desde Capas o al usar la tool de red.
  roadMesh: false,
};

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
  const editor = useMapEditor(datasetId ?? null);
  const [layers, setLayers] = useState<LayerVisibility>(DEFAULT_LAYERS);
  const { edges: networkEdges } = useNetworkEdges(layers.network);
  const { connections } = useMapConnections(datasetId ?? null, layers.connections);
  // Viewport reportado por el canvas → la malla vial se pide por bbox
  // (post-import son ~95k aristas; el listado completo es inviable).
  const [roadBbox, setRoadBbox] = useState<string | null>(null);
  // Solo se descarga la malla si la capa está visible o se está editando
  // — con la capa apagada (default) el payload se ahorra completo.
  const road = useMapRoadNetwork(
    datasetId ?? null,
    roadBbox,
    layers.roadMesh || editor.tool === 'road'
  );
  const roadNodes = road.nodes;
  const roadEdges = road.edges;
  const refreshRoad = road.refresh;

  // Cuando un job de recálculo termina, las distancias de las rutas
  // draft cambiaron en BD — refrescar solo esa capa.
  const jobStatusesRef = useRef<Map<string, string>>(new Map());
  useEffect(() => {
    for (const job of jobs) {
      const prev = jobStatusesRef.current.get(job.id);
      jobStatusesRef.current.set(job.id, job.status);
      if (
        (job.kind === 'recompute' || job.kind === 'road_import') &&
        prev &&
        (prev === 'pending' || prev === 'running') &&
        job.status === 'completed'
      ) {
        void refreshLayers();
        void refresh();
        if (job.kind === 'road_import') void refreshRoad();
      } else if (
        job.kind === 'road_import' &&
        prev &&
        (prev === 'pending' || prev === 'running') &&
        job.status === 'failed'
      ) {
        notifications.show({
          color: 'red',
          message: `La importación de red vial falló: ${job.error ?? 'error desconocido'}`,
        });
      }
    }
  }, [jobs, refreshLayers, refresh, refreshRoad]);

  const [selectedStop, setSelectedStop] = useState<MapStopListItem | null>(null);
  const [importOpened, setImportOpened] = useState(false);
  const [exportOpened, setExportOpened] = useState(false);
  const [recomputing, setRecomputing] = useState(false);
  const [routeName, setRouteName] = useState('');
  const [routeSaveOpen, setRouteSaveOpen] = useState(false);
  const [savingRoute, setSavingRoute] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);
  const [importingRoad, setImportingRoad] = useState(false);
  const mapRef = useRef<EditorMapHandle | null>(null);

  /** Modal de confirmación para borrados — reemplaza window.confirm. */
  const askConfirm = useCallback((cfg: ConfirmDialogState) => {
    setConfirmState(cfg);
  }, []);

  /** Viewport del canvas → bbox redondeado a ~1 km para no refetchear
   * la malla vial en cada pan mínimo. */
  const handleViewportChange = useCallback((bbox: string) => {
    const rounded = bbox
      .split(',')
      .map((v) => Number(v).toFixed(2))
      .join(',');
    setRoadBbox((prev) => (prev === rounded ? prev : rounded));
  }, []);

  const roadImportActive = jobs.some(
    (j) =>
      j.kind === 'road_import' &&
      (j.status === 'pending' || j.status === 'running')
  );
  const roadStats = (dataset?.stats_json ?? {}) as {
    road_nodes?: number;
    road_edges?: number;
  };
  const roadCount = (roadStats.road_nodes ?? 0) + (roadStats.road_edges ?? 0);

  /** Encola la carga de la red vial OSM real en la malla editable —
   * job masivo (~150k filas), por eso va por cola y no síncrono. */
  const importOsmRoadNetwork = useCallback(async () => {
    if (!datasetId) return;
    setImportingRoad(true);
    try {
      await mapsApi.importOsmRoadNetwork(datasetId);
      notifications.show({
        color: 'blue',
        message: 'Importación de red vial encolada — ver pestaña Tareas',
      });
      void refreshJobs();
    } catch (err) {
      notifications.show({
        color: 'red',
        message:
          err instanceof Error ? err.message : 'Error al encolar la importación',
      });
    } finally {
      setImportingRoad(false);
    }
  }, [datasetId, refreshJobs]);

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

  const performDeleteStop = useCallback(async (stop: MapStopListItem) => {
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

  const deleteStop = useCallback((stop: MapStopListItem) => {
    askConfirm({
      title: 'Eliminar parada',
      message: `Se eliminará "${stop.name}" (${stop.stop_key}) del dataset.`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: () => void performDeleteStop(stop),
    });
  }, [askConfirm, performDeleteStop]);

  const deleteVirtualEdge = useCallback((edge: MapVirtualEdge) => {
    askConfirm({
      title: 'Quitar arista virtual',
      message: `Se quitará la conexión ${edge.stop_key_a} ↔ ${edge.stop_key_b}.`,
      confirmLabel: 'Quitar',
      danger: true,
      onConfirm: () => void (async () => {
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
      })(),
    });
  }, [askConfirm, removeVirtualEdge, refresh]);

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

  /** Tool "red": el usuario trazó una vía con Draw de OL — el backend
   * remuestrea el linestring en nodos+aristas que conservan la forma. */
  const handleDrawRoadPath = useCallback(async (coords: [number, number][]) => {
    if (!datasetId || coords.length < 2) return;
    try {
      const result = await mapsApi.createRoadPath(datasetId, coords);
      notifications.show({
        color: 'green',
        message: `Vía creada: ${result.nodes_created} nodos, ${result.edges_created} aristas`,
      });
      void refreshRoad();
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al crear la vía',
      });
    }
  }, [datasetId, refreshRoad, refresh]);

  /** Arrastre de un nodo vial (Modify de OL) → PATCH lat/lon. */
  const handleRoadNodeMoved = useCallback(async (
    node: MapRoadNode,
    lat: number,
    lon: number
  ) => {
    if (!datasetId) return;
    try {
      await mapsApi.updateRoadNode(datasetId, node.id, { lat, lon });
      void refreshRoad();
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al mover el nodo vial',
      });
      void refreshRoad();
    }
  }, [datasetId, refreshRoad, refresh]);

  const deleteRoadNode = useCallback((node: MapRoadNode) => {
    if (!datasetId) return;
    askConfirm({
      title: 'Eliminar nodo vial',
      message: `Se eliminará el nodo ${node.node_key} y todas sus aristas viales.`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: () => void (async () => {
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
      })(),
    });
  }, [datasetId, askConfirm, refreshRoad, refresh]);

  const deleteRoadEdge = useCallback((edge: MapRoadEdge) => {
    if (!datasetId) return;
    askConfirm({
      title: 'Quitar arista vial',
      message: `Se quitará la conexión vial ${edge.a_key} ↔ ${edge.b_key}.`,
      confirmLabel: 'Quitar',
      danger: true,
      onConfirm: () => void (async () => {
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
      })(),
    });
  }, [datasetId, askConfirm, refreshRoad, refresh]);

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
  }, [datasetId, editorMapClick, upsertStop, refresh]);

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
      return 'Traza la vía sobre el mapa — snap a nodos/paradas, doble click para terminar. En modo red también puedes arrastrar nodos existentes';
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

  const deleteRoute = useCallback((route: MapRouteDraft) => {
    askConfirm({
      title: 'Eliminar ruta',
      message: `Se eliminará la ruta "${route.name}".`,
      confirmLabel: 'Eliminar',
      danger: true,
      onConfirm: () => void (async () => {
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
      })(),
    });
  }, [askConfirm, removeRoute, refresh]);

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
              networkEdges={networkEdges}
              connections={connections}
              layers={layers}
              tool={editor.tool}
              mapClickEnabled={editor.tool === 'add'}
              onMapClick={handleMapClick}
              onStopClick={handleStopClick}
              onDeleteEdge={deleteVirtualEdge}
              onDeleteRoute={deleteRoute}
              onRecomputeRoute={recomputeRoute}
              onDeleteRoadNode={deleteRoadNode}
              onDeleteRoadEdge={deleteRoadEdge}
              onCreateConnectionEdge={createVirtualEdgeFromConnectionLine}
              onDrawRoadPath={handleDrawRoadPath}
              onRoadNodeMoved={handleRoadNodeMoved}
              onViewportChange={handleViewportChange}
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
            onToolChange={editor.selectTool}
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
            {editor.tool === 'road' && (
              <Tooltip
                label={
                  roadCount > 0
                    ? `La malla ya tiene ${roadCount.toLocaleString('es-CO')} elementos — la importación es idempotente`
                    : 'Vuelca la red vial OSM real (~150 mil elementos) en la malla editable'
                }
                position="top"
                withArrow
              >
                <Button
                  size="compact-xs"
                  variant="light"
                  color="green"
                  leftSection={<Waypoints size={13} />}
                  loading={importingRoad || roadImportActive}
                  onClick={() => void importOsmRoadNetwork()}
                  style={{ flexShrink: 0 }}
                >
                  {roadImportActive ? 'Importando…' : 'Cargar red OSM'}
                </Button>
              </Tooltip>
            )}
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

      <ConfirmDialog
        state={confirmState}
        onClose={() => setConfirmState(null)}
      />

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
