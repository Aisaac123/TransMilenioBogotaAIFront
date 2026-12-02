import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Paper,
  Progress,
  Stack,
  Switch,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  ArrowLeft,
  Download,
  Flame,
  RefreshCw,
  Upload,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import { apiFetch } from '../../services/api/http';
import { mapsApi } from '../../services/api/mapsApi';
import { useMapDataset } from '../../hooks/useMapDataset';
import { useMapJobs, useMapStops } from '../../hooks/useMapEditorData';
import type { MapJobStatus, MapStopListItem } from '../../services/types/maps.types';
import MapCanvas from './editor/MapCanvas';
import StopInspector from './editor/StopInspector';
import MapImportDialog from './MapImportDialog';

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

/** Editor Leaflet del dataset: paradas + heatmap + importación (§9). */
const MapEditorPage = () => {
  const { datasetId } = useParams<{ datasetId: string }>();
  const navigate = useNavigate();
  const { dataset, isLoading, error, refresh } = useMapDataset(datasetId ?? null);
  const { stops, isLoading: stopsLoading, refresh: refreshStops } = useMapStops(datasetId ?? null);
  const { jobs, refresh: refreshJobs } = useMapJobs(datasetId ?? null);

  const [showHeatmap, setShowHeatmap] = useState(false);
  const [selectedStop, setSelectedStop] = useState<MapStopListItem | null>(null);
  const [importOpened, setImportOpened] = useState(false);
  const [recomputing, setRecomputing] = useState(false);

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

      <Group gap="md" align="flex-start">
        <Stack gap="md" style={{ flex: 1, minWidth: 0 }}>
          <Paper withBorder radius="lg" style={{ overflow: 'hidden' }}>
            <div style={{ height: '65vh', minHeight: 420 }}>
              {stopsLoading ? (
                <Center h="100%">
                  <Loader />
                </Center>
              ) : (
                <MapCanvas
                  stops={stops}
                  showHeatmap={showHeatmap}
                  selectedStopId={selectedStop?.id ?? null}
                  onSelectStop={setSelectedStop}
                />
              )}
            </div>
          </Paper>

          <Card withBorder radius="lg" padding="sm" className="section-card">
            <Group justify="space-between" wrap="wrap">
              <Group gap="sm">
                <Switch
                  label={
                    <Group gap={4}>
                      <Flame size={14} />
                      <Text size="sm">Heatmap de demanda</Text>
                    </Group>
                  }
                  checked={showHeatmap}
                  onChange={(e) => setShowHeatmap(e.currentTarget.checked)}
                />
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
              </Group>
            </Group>
          </Card>
        </Stack>

        <Stack gap="md" style={{ width: 320, flexShrink: 0 }}>
          {selectedStop && (
            <StopInspector
              key={selectedStop.id}
              stop={selectedStop}
              onClose={() => setSelectedStop(null)}
              onSaved={() => { void refreshStops(); setSelectedStop(null); }}
              onDeleted={() => { void refreshStops(); setSelectedStop(null); }}
            />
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
                      <Badge size="xs" color={JOB_STATUS_COLOR[job.status]} variant="light">
                        {job.status}
                      </Badge>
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
    </Stack>
  );
};

export default MapEditorPage;
