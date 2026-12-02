import { useEffect, useRef, useState } from 'react';
import {
  Button,
  FileInput,
  Group,
  Modal,
  NumberInput,
  Progress,
  Select,
  Stack,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Download, Upload } from 'lucide-react';
import { mapsApi } from '../../services/api/mapsApi';
import { useMapJob } from '../../hooks/useMapJob';
import type { MapImportKind, MapJobStatus } from '../../services/types/maps.types';

interface MapImportDialogProps {
  opened: boolean;
  onClose: () => void;
  datasetId: string;
  onImported: () => void;
}

const TEMPLATE_KINDS: { value: MapImportKind; label: string }[] = [
  { value: 'stops', label: 'Paradas (stops)' },
  { value: 'demands', label: 'Demanda agregada' },
  { value: 'demands_detail', label: 'Demanda detalle (ruta/hora)' },
  { value: 'zones', label: 'Zonas' },
  { value: 'od_matrix', label: 'Matriz OD' },
];

const KIND_LABEL: Record<string, string> = {
  stops: 'Paradas',
  demands: 'Demanda',
  demands_detail: 'Demanda detalle',
  zones: 'Zonas',
  od_matrix: 'Matriz OD',
};

const STATUS_COLOR: Record<MapJobStatus, string> = {
  pending: 'blue',
  running: 'blue',
  completed: 'green',
  failed: 'red',
  cancelled: 'gray',
};

/** Diálogo de importación: multi-archivo + polling del job (§9.5, §6). */
const MapImportDialog = ({ opened, onClose, datasetId, onImported }: MapImportDialogProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [kind, setKind] = useState<MapImportKind | null>(null);
  const [workers, setWorkers] = useState<number | ''>(4);
  const [submitting, setSubmitting] = useState(false);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const importedRef = useRef(false);

  const { job, cancel } = useMapJob(activeJobId);

  const reset = () => {
    setFiles([]);
    setKind(null);
    setWorkers(4);
    setActiveJobId(null);
    importedRef.current = false;
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const submit = async () => {
    if (files.length === 0) return;
    setSubmitting(true);
    try {
      const created = await mapsApi.importFiles(datasetId, files, {
        kind: kind ?? undefined,
        workers: typeof workers === 'number' ? workers : undefined,
      });
      setActiveJobId(created.job_id);
      notifications.show({
        color: 'blue',
        message: 'Importación encolada — el progreso aparece abajo',
      });
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al importar',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Al terminar el job notificamos una sola vez y refrescamos las paradas.
  useEffect(() => {
    if (job?.status === 'completed' && !importedRef.current) {
      importedRef.current = true;
      onImported();
      notifications.show({ color: 'green', message: 'Importación completada' });
    }
    if (job?.status === 'failed') {
      notifications.show({
        color: 'red',
        message: `Importación fallida: ${job.error ?? 'error desconocido'}`,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.status]);

  const downloadTemplate = async (k: MapImportKind) => {
    try {
      const blob = await mapsApi.downloadTemplate(k);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${k}_template.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al descargar plantilla',
      });
    }
  };

  const isActive = !!job && (job.status === 'pending' || job.status === 'running');

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title="Importar archivos al dataset"
      size="lg"
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          Sube CSV, GeoJSON o un ZIP (máx. 20 archivos, 50MB c/u). El tipo se
          detecta por el nombre del archivo; con un solo archivo puedes forzarlo.
        </Text>

        <FileInput
          label="Archivos"
          placeholder="Selecciona archivos…"
          multiple
          accept=".csv,.geojson,.json,.zip"
          value={files}
          onChange={(v) => setFiles(Array.isArray(v) ? v : v ? [v] : [])}
        />

        <Group grow>
          <Select
            label="Tipo (opcional, solo 1 archivo)"
            placeholder="Autodetectar"
            data={TEMPLATE_KINDS}
            value={kind}
            onChange={(v) => setKind(v as MapImportKind | null)}
            clearable
          />
          <NumberInput
            label="Workers"
            min={1}
            max={16}
            value={workers}
            onChange={(v) => setWorkers(typeof v === 'number' ? v : '')}
          />
        </Group>

        {activeJobId && job && (
          <Stack gap={4}>
            <Group justify="space-between">
              <Text size="sm" fw={500}>
                Job {job.status}
                {job.stage ? ` · ${job.stage}` : ''}
              </Text>
              <Text size="xs" c="dimmed">
                {job.progress}%
              </Text>
            </Group>
            <Progress
              value={job.progress}
              color={STATUS_COLOR[job.status]}
              animated={isActive}
            />
            {job.files_json && job.files_json.length > 0 && (
              <Text size="xs" c="dimmed">
                {job.files_json.map((f) => `${f.filename} (${KIND_LABEL[f.kind] ?? f.kind})`).join(', ')}
              </Text>
            )}
            {job.result_json?.files?.some((f) => f.status === 'failed') && (
              <Text size="xs" c="red">
                {job.result_json.files
                  .filter((f) => f.status === 'failed')
                  .map((f) => `${f.filename}: ${f.error ?? 'error'}`)
                  .join(' · ')}
              </Text>
            )}
            {isActive && (
              <Button
                size="xs"
                variant="light"
                color="red"
                onClick={() => void cancel()}
                style={{ alignSelf: 'flex-start' }}
              >
                Cancelar job
              </Button>
            )}
          </Stack>
        )}

        <Group justify="space-between">
          <Text size="xs" c="dimmed">
            Plantillas:
          </Text>
          <Group gap="xs">
            {TEMPLATE_KINDS.map((t) => (
              <Button
                key={t.value}
                size="compact-xs"
                variant="subtle"
                leftSection={<Download size={12} />}
                onClick={() => void downloadTemplate(t.value)}
              >
                {t.label}
              </Button>
            ))}
          </Group>
        </Group>

        <Group justify="flex-end">
          {!activeJobId && (
            <Button
              leftSection={<Upload size={16} />}
              onClick={() => void submit()}
              loading={submitting}
              disabled={files.length === 0}
            >
              Importar
            </Button>
          )}
          {activeJobId && !isActive && (
            <Button variant="light" onClick={reset}>
              Nueva importación
            </Button>
          )}
        </Group>
      </Stack>
    </Modal>
  );
};

export default MapImportDialog;
