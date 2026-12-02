import { useCallback, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Button,
  Card,
  Center,
  Group,
  Loader,
  Modal,
  Paper,
  Progress,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  ArrowLeft,
  Download,
  FileArchive,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type L from 'leaflet';
import PageHeader from '../../components/ui/PageHeader';
import { apiFetch } from '../../services/api/http';
import { mapsApi } from '../../services/api/mapsApi';
import { useMapDataset } from '../../hooks/useMapDataset';
import { useMapEditor } from '../../hooks/useMapEditor';
import { useMapJobs, useMapLayersData, useMapStops } from '../../hooks/useMapEditorData';
import type {
  HeatmapConfig,
  MapJobStatus,
  MapSavedView,
  MapStopListItem,
} from '../../services/types/maps.types';
import MapCanvas from './editor/MapCanvas';
import StopInspector from './editor/StopInspector';
import MapImportDialog from './MapImportDialog';
import MapExportDialog from './MapExportDialog';
import MapToolbar from './editor/MapToolbar';
import MapLegend from './editor/MapLegend';
import HeatmapPanel from './editor/HeatmapPanel';
import SavedViewsPanel from './editor/SavedViewsPanel';
import DatasetSettingsPanel from './editor/DatasetSettingsPanel';

const JOB_STATUS_COLOR: Record<MapJobStatus, string> = {
  pending: 'blue',
  running: 'blue',
  completed: 'green',
  failed: 'red',
  cancelled: 'gray',
};

const KIND_LABEL: Record<string, string> = {
  import: 'Importación',
  export: 'Exportación',
  recompute: 'Recálculo',
};

/** Editor Leaflet del dataset: paradas + heatmap + herramientas (§9). */
const MapEditorPage = () => {
  const { datasetId } = useParams<{ datasetId: string }>();
  const navigate = useNavigate();
  const { dataset, isLoading, error, refresh } = useMapDataset(datasetId ?? null);
  const { stops, isLoading: stopsLoading, refresh: refreshStops } = useMapStops(datasetId ?? null);
  const { jobs, refresh: refreshJobs } = useMapJobs(datasetId ?? null);
  const { zones, routes, virtualEdges, refreshLayers } = useMapLayersData(datasetId ?? null);
  const editor = useMapEditor(datasetId ?? null);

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

  const deleteStop = async (stop: MapStopListItem) => {
    try {
      await mapsApi.deleteStop(stop.id);
      notifications.show({ color: 'green', message: `Parada "${stop.name}" eliminada` });
      if (selectedStop?.id === stop.id) setSelectedStop(null);
      void refreshStops();
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al eliminar',
      });
    }
  };

  const handleStopClick = (stop: MapStopListItem) => {
    if (editor.tool === 'connect' && editor.distance.isLoading) return;
    // pan/add → onSelect (inspector); connect → par origen/destino +
    // distancia; delete → borrado. Todo dentro del hook.
    void editor.handleStopClick(stop, {
      onSelect: setSelectedStop,
      onDelete: deleteStop,
    });
  };

  const handleMapClick = (lat: number, lon: number) => {
    if (!datasetId) return;
    void editor.handleMapClick(lat, lon, {
      createStop: (payload) => mapsApi.createStop(datasetId, payload),
      onCreated: (created) => {
        void refreshStops();
        void refresh();
        if (created) setSelectedStop(created as MapStopListItem);
        notifications.show({ color: 'green', message: 'Parada creada — edítala en el panel' });
      },
    });
  };

  const connectHint =
    editor.tool === 'connect'
      ? editor.connectFirst
        ? 'Ahora haz click en la parada destino'
        : 'Haz click en la parada origen'
      : editor.tool === 'add'
        ? 'Click en el mapa para crear una parada (se ajusta a la red vial)'
        : editor.tool === 'route'
          ? editor.routeDraft
            ? `${editor.routeDraft.stopKeys.length} paradas — click en otra para añadir, en la última para deshacer`
            : 'Click en las paradas en orden para dibujar la ruta'
          : editor.tool === 'delete'
            ? 'Click en una parada para eliminarla'
            : null;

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
        <PageHeader title="Editor de mapa" />
        <Text c="red">{error ?? 'Dataset no encontrado'}</Text>
        <Button variant="light" leftSection={<ArrowLeft size={16} />} onClick={() => navigate('/mapas')}>
          Volver a datasets
        </Button>
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      <PageHeader
        title={dataset.name}
        description={`Dataset ${dataset.status} · rev ${dataset.revision} · ${stops.length} paradas`}
        actions={
          <Group gap="xs">
            <Button
              variant="light"
              leftSection={<ArrowLeft size={16} />}
              onClick={() => navigate('/mapas')}
            >
              Datasets
            </Button>
            <Button
              variant="light"
              leftSection={<Upload size={16} />}
              onClick={() => setImportOpened(true)}
            >
              Importar
            </Button>
            <Button
              variant="light"
              leftSection={<RefreshCw size={16} />}
              loading={recomputing}
              onClick={() => void recompute()}
            >
              Recalcular demanda
            </Button>
          </Group>
        }
      />

      <Paper withBorder radius="lg" p="xs" className="section-card">
        <Group gap="xs" wrap="wrap" justify="space-between">
          <Group gap="xs" wrap="wrap">
            <MapToolbar
              tool={editor.tool}
              onToolChange={editor.selectTool}
              heatmapOn={editor.heatmapOn}
              onToggleHeatmap={() => editor.setHeatmapOn(!editor.heatmapOn)}
              connectHint={connectHint}
            />
            {editor.routeDraft && (
              <>
                <Button
                  size="compact-sm"
                  color="green"
                  onClick={() => setRouteSaveOpen(true)}
                  disabled={editor.routeDraft.stopKeys.length < 2}
                >
                  Guardar ruta ({editor.routeDraft.stopKeys.length})
                </Button>
                <Button
                  size="compact-xs"
                  variant="subtle"
                  color="gray"
                  onClick={editor.clearRouteDraft}
                >
                  Descartar
                </Button>
              </>
            )}
            {editor.heatmapOn && (
              <HeatmapPanel
                stops={stops}
                config={editor.heatmap}
                onChange={editor.setHeatmap}
              />
            )}
            {datasetId && (
              <SavedViewsPanel
                datasetId={datasetId}
                mapRef={mapRef}
                layers={currentLayers}
                onApplied={applyViewLayers}
              />
            )}
            <DatasetSettingsPanel dataset={dataset} onSaved={() => void refresh()} />
          </Group>
          <Group gap="xs">
            <Text size="xs" c="dimmed">Exportar:</Text>
            {(['stops', 'demands', 'demands_detail'] as const).map((k) => (
              <Button
                key={k}
                size="compact-xs"
                variant="subtle"
                leftSection={<Download size={12} />}
                onClick={() => downloadExport(k)}
              >
                {k}
              </Button>
            ))}
            <Button
              size="compact-xs"
              variant="light"
              leftSection={<FileArchive size={12} />}
              onClick={() => setExportOpened(true)}
            >
              ZIP completo
            </Button>
          </Group>
        </Group>
      </Paper>

      <Group gap="md" align="flex-start">
        <Stack gap="md" style={{ flex: 1, minWidth: 0 }}>
          <Paper withBorder radius="lg" style={{ overflow: 'hidden', position: 'relative' }}>
            <div style={{ height: '68vh', minHeight: 440 }}>
              {stopsLoading ? (
                <Center h="100%">
                  <Loader />
                </Center>
              ) : (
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
                  mapClickEnabled={editor.tool === 'add'}
                  onMapClick={handleMapClick}
                  onStopClick={handleStopClick}
                  mapRef={mapRef}
                />
              )}
            </div>
            <MapLegend />
          </Paper>
        </Stack>

        <Stack gap="md" style={{ width: 320, flexShrink: 0 }}>
          {selectedStop && (
            <StopInspector
              key={selectedStop.id}
              stop={selectedStop}
              onClose={() => setSelectedStop(null)}
              onSaved={() => { void refreshStops(); void refresh(); setSelectedStop(null); }}
              onDeleted={() => { void refreshStops(); void refresh(); setSelectedStop(null); }}
            />
          )}

          {editor.distance.result && (
            <Card withBorder radius="lg" padding="md" className="section-card">
              <Stack gap={4}>
                <Text fw={600} size="sm">Distancia por la red</Text>
                <Text size="sm">
                  Red:{' '}
                  <b>{editor.distance.result.network_km?.toFixed(2) ?? '—'} km</b>
                  {' · '}Recta:{' '}
                  {editor.distance.result.straight_km?.toFixed(2) ?? '—'} km
                </Text>
                {editor.distance.result.snapped && (
                  <Text size="xs" c="dimmed">Extremos ajustados a la red vial</Text>
                )}
                <Button
                  size="compact-xs"
                  variant="subtle"
                  onClick={editor.resetConnection}
                  style={{ alignSelf: 'flex-start' }}
                >
                  Limpiar
                </Button>
              </Stack>
            </Card>
          )}

          {jobs.length > 0 && (
            <Card withBorder radius="lg" padding="md" className="section-card">
              <Stack gap="sm">
                <Text fw={600} size="sm">Jobs</Text>
                {jobs.slice(0, 6).map((job) => (
                  <Stack key={job.id} gap={2}>
                    <Group justify="space-between">
                      <Text size="xs">
                        {KIND_LABEL[job.kind] ?? job.kind}
                        {job.stage ? ` · ${job.stage}` : ''}
                      </Text>
                      <Text size="xs" c={JOB_STATUS_COLOR[job.status] === 'red' ? 'red' : 'dimmed'}>
                        {job.status}
                      </Text>
                    </Group>
                    {(job.status === 'pending' || job.status === 'running') && (
                      <Progress value={job.progress} size="xs" animated />
                    )}
                    {job.error && (
                      <Text size="xs" c="red" lineClamp={2}>{job.error}</Text>
                    )}
                  </Stack>
                ))}
              </Stack>
            </Card>
          )}
        </Stack>
      </Group>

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
    </Stack>
  );
};

export default MapEditorPage;
