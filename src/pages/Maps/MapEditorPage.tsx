import { useCallback, useRef, useState } from 'react';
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
import { useMapConnections, useNetworkEdges } from '../../hooks/useMapNetwork';
import type {
  HeatmapConfig,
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
};

/** Editor Leaflet del dataset: workspace GIS a pantalla completa (§9). */
const MapEditorPage = () => {
  const { datasetId } = useParams<{ datasetId: string }>();
  const navigate = useNavigate();
  const { dataset, isLoading, error, refresh } = useMapDataset(datasetId ?? null);
  const { stops, isLoading: stopsLoading, error: stopsError, refresh: refreshStops, upsertStop, removeStop } = useMapStops(datasetId ?? null);
  const { jobs, refresh: refreshJobs } = useMapJobs(datasetId ?? null);
  const { zones, routes, virtualEdges, refreshLayers } = useMapLayersData(datasetId ?? null);
  const { edges: networkEdges } = useNetworkEdges();
  const { connections } = useMapConnections(datasetId ?? null);
  const editor = useMapEditor(datasetId ?? null);
  const [layers, setLayers] = useState<LayerVisibility>(DEFAULT_LAYERS);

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
  }, [refreshStops, refresh, refreshJobs]);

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

  const deleteVirtualEdge = async (edge: MapVirtualEdge) => {
    if (!window.confirm(`¿Quitar la arista virtual ${edge.stop_key_a} ↔ ${edge.stop_key_b}?`)) return;
    try {
      await mapsApi.deleteVirtualEdge(edge.id);
      notifications.show({ color: 'green', message: 'Arista virtual eliminada' });
      void refreshLayers();
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al eliminar la arista',
      });
    }
  };

  /** Crea arista virtual parada→nodo desde el popup de una conexión:
   * engancha la parada a la malla vial en el grafo exportado al GA. */
  const createVirtualEdgeFromConnectionLine = async (c: MapStopConnection) => {
    if (!datasetId || c.node_id == null) return;
    try {
      await mapsApi.createVirtualEdge(datasetId, {
        stop_key_a: c.stop_key,
        stop_key_b: c.node_id,
      });
      notifications.show({ color: 'green', message: `Parada ${c.stop_key} conectada al nodo ${c.node_id}` });
      void refreshLayers();
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al crear la arista',
      });
    }
  };

  /** Guarda el último par medido como arista virtual stop↔stop. */
  const createVirtualEdgeFromConnection = async () => {
    const pair = editor.connectionPair;
    if (!pair || !datasetId) return;
    try {
      await mapsApi.createVirtualEdge(datasetId, {
        stop_key_a: pair.aKey,
        stop_key_b: pair.bKey,
        weight_km: pair.networkKm ?? undefined,
      });
      notifications.show({ color: 'green', message: 'Arista virtual creada' });
      void refreshLayers();
      void refresh();
      editor.resetConnection();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al crear la arista',
      });
    }
  };

  const { tool: activeTool, handleStopClick: editorStopClick, distance: editorDistance } = editor;
  const handleStopClick = useCallback((stop: MapStopListItem) => {
    if (activeTool === 'connect' && editorDistance.isLoading) return;
    void editorStopClick(stop, {
      onSelect: setSelectedStop,
      onDelete: deleteStop,
    });
  }, [activeTool, editorDistance.isLoading, editorStopClick, deleteStop]);

  const handleMapClick = (lat: number, lon: number) => {
    if (!datasetId) return;
    void editor.handleMapClick(lat, lon, {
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
  };

  const toolHint =
    editor.tool === 'connect'
      ? editor.connectFirst
        ? 'Ahora haz click en la parada destino'
        : 'Haz click en la parada origen para medir la distancia por la red'
      : editor.tool === 'add'
        ? 'Click en el mapa para crear una parada (se ajusta a la red vial)'
        : editor.tool === 'route'
          ? editor.routeDraft
            ? `${editor.routeDraft.stopKeys.length} paradas — click en otra para añadir, en la última para deshacer`
            : 'Click en las paradas en orden para dibujar la ruta'
          : editor.tool === 'delete'
            ? 'Click en una parada para eliminarla · las aristas virtuales se quitan desde su popup'
            : 'Click en una parada para inspeccionarla';

  const saveRoute = async () => {
    if (!routeName.trim()) return;
    setSavingRoute(true);
    try {
      const route = await editor.saveRouteDraft(routeName.trim());
      if (route) {
        notifications.show({ color: 'green', message: `Ruta "${route.name}" guardada` });
        setRouteSaveOpen(false);
        setRouteName('');
        void refreshLayers();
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

  if (isLoading) {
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
              networkEdges={networkEdges}
              connections={connections}
              layers={layers}
              mapClickEnabled={editor.tool === 'add'}
              onMapClick={handleMapClick}
              onStopClick={handleStopClick}
              onDeleteEdge={(edge) => void deleteVirtualEdge(edge)}
              onCreateConnectionEdge={(c) => void createVirtualEdgeFromConnectionLine(c)}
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
          onInspectorSaved={() => {
            void refreshStops();
            void refresh();
            setSelectedStop(null);
          }}
          onInspectorDeleted={() => {
            void refreshStops();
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
