import { Button, Group, Loader, Modal, Progress, Stack, Text } from '@mantine/core';
import { Download, FileArchive } from 'lucide-react';
import { useMapExport } from '../../hooks/useMapExport';

interface MapExportDialogProps {
  opened: boolean;
  onClose: () => void;
  datasetId: string;
  datasetName: string;
}

const STAGE_LABELS: Record<string, string> = {
  starting: 'Iniciando…',
  exporting: 'Generando archivos…',
};

/**
 * Dialog del export completo del dataset (Fase 4): encola el job
 * ``export`` al abrirse, muestra el progreso y permite descargar el
 * ZIP (todas las entidades + manifest.json) al completarse.
 */
const MapExportDialog = ({ opened, onClose, datasetId, datasetName }: MapExportDialogProps) => {
  const { job, error, isStarting, start, download, cancel, reset } = useMapExport(datasetId);

  const handleClose = () => {
    reset();
    onClose();
  };

  const status = job?.status;
  const isActive = status === 'pending' || status === 'running';

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={
        <Group gap="xs">
          <FileArchive size={18} />
          <Text fw={600}>Exportar dataset completo</Text>
        </Group>
      }
      size="md"
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          Genera un ZIP con todas las entidades del dataset «{datasetName}»
          (paradas, demanda, zonas, rutas, aristas virtuales, matriz OD y
          manifiesto). La exportación corre en segundo plano.
        </Text>

        {!job && !isStarting && (
          <Button onClick={() => void start()} leftSection={<FileArchive size={16} />}>
            Iniciar exportación
          </Button>
        )}
        {isStarting && <Loader size="sm" />}

        {job && (
          <Stack gap="xs">
            <Group justify="space-between">
              <Text size="sm">
                {STAGE_LABELS[job.stage ?? ''] ?? job.stage ?? 'En cola…'}
              </Text>
              <Text size="sm" fw={600}>{job.progress}%</Text>
            </Group>
            <Progress value={job.progress} animated={isActive} />
            {isActive && (
              <Button variant="subtle" color="red" size="xs" onClick={() => void cancel()}>
                Cancelar
              </Button>
            )}
          </Stack>
        )}

        {status === 'completed' && (
          <Button
            leftSection={<Download size={16} />}
            onClick={() => void download(`${datasetName.replace(/\s+/g, '_')}_export.zip`)}
          >
            Descargar ZIP
          </Button>
        )}
        {status === 'failed' && (
          <Text size="sm" c="red">{job?.error ?? 'La exportación falló'}</Text>
        )}
        {status === 'cancelled' && <Text size="sm" c="dimmed">Exportación cancelada</Text>}
        {error && <Text size="sm" c="red">{error}</Text>}
      </Stack>
    </Modal>
  );
};

export default MapExportDialog;
