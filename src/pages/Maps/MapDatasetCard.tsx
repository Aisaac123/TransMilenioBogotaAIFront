import { Badge, Button, Card, Group, Menu, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate } from 'react-router-dom';
import { Copy, MapPin, MapPinned, MoreVertical, Package, Trash2 } from 'lucide-react';
import type { MapDataset } from '../../services/types/maps.types';
import { mapsApi } from '../../services/api/mapsApi';

interface MapDatasetCardProps {
  dataset: MapDataset;
  isActive: boolean;
  onChanged: () => void;
  onError: (message: string) => void;
}

const STATUS_META: Record<string, { label: string; color: string }> = {
  draft: { label: 'Borrador', color: 'gray' },
  active: { label: 'Activo', color: 'green' },
  frozen: { label: 'Congelado', color: 'blue' },
  archived: { label: 'Archivado', color: 'orange' },
};

const SOURCE_LABELS: Record<string, string> = {
  manual: 'Manual',
  etl_import: 'Import ETL',
  duplicate: 'Duplicado',
  upload: 'Upload',
};

/** Tarjeta de dataset con acciones (activar/archivar/duplicar/eliminar). */
const MapDatasetCard = ({
  dataset,
  isActive,
  onChanged,
  onError,
}: MapDatasetCardProps) => {
  const navigate = useNavigate();
  const stats = dataset.stats_json ?? {};
  const status = STATUS_META[dataset.status] ?? STATUS_META.draft;

  const run = async (action: () => Promise<unknown>, okMsg: string) => {
    try {
      await action();
      notifications.show({ color: 'green', title: okMsg, message: okMsg });
      onChanged();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error inesperado';
      notifications.show({ color: 'red', title: 'Operación fallida', message: msg });
      onError(msg);
    }
  };

  const handleDuplicate = () =>
    run(
      () => mapsApi.duplicateDataset(dataset.id, `${dataset.name} (copia)`),
      'Dataset duplicado',
    );

  const handleActivate = () =>
    run(() => mapsApi.activateDataset(dataset.id), 'Dataset activado');

  const handleArchive = () =>
    run(() => mapsApi.archiveDataset(dataset.id), 'Dataset archivado');

  const handleDelete = () =>
    run(() => mapsApi.deleteDataset(dataset.id), 'Dataset eliminado');

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Stack gap={4} style={{ minWidth: 0 }}>
            <Group gap="xs" wrap="wrap">
              <Text fw={700} size="lg" truncate>
                {dataset.name}
              </Text>
              <Badge color={status.color} variant="light" size="sm">
                {status.label}
              </Badge>
              {isActive && (
                <Badge color="green" variant="filled" size="sm">
                  En uso por el GA
                </Badge>
              )}
            </Group>
            {dataset.description && (
              <Text size="sm" c="dimmed" lineClamp={2}>
                {dataset.description}
              </Text>
            )}
          </Stack>

          <Group gap="xs" wrap="nowrap">
            <Button
              variant="light"
              size="compact-sm"
              leftSection={<MapPinned size={14} />}
              onClick={() => navigate(`/mapas/${dataset.id}`)}
            >
              Abrir editor
            </Button>
          <Menu shadow="md" width={200} position="bottom-end">
            <Menu.Target>
              <Button variant="subtle" size="compact-sm" aria-label="Acciones">
                <MoreVertical size={16} />
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              {dataset.status !== 'active' && (
                <Menu.Item leftSection={<MapPin size={14} />} onClick={handleActivate}>
                  Activar (usar en el GA)
                </Menu.Item>
              )}
              <Menu.Item leftSection={<Copy size={14} />} onClick={handleDuplicate}>
                Duplicar
              </Menu.Item>
              {dataset.status !== 'archived' && dataset.status !== 'active' && (
                <Menu.Item leftSection={<Package size={14} />} onClick={handleArchive}>
                  Archivar
                </Menu.Item>
              )}
              {dataset.status === 'draft' && (
                <Menu.Item
                  leftSection={<Trash2 size={14} />}
                  color="red"
                  onClick={handleDelete}
                >
                  Eliminar
                </Menu.Item>
              )}
            </Menu.Dropdown>
          </Menu>
          </Group>
        </Group>

        <Group gap="lg" wrap="wrap">
          <Text size="xs" c="dimmed">
            <Text span fw={600} c="var(--mantine-color-text)">
              {stats.active_stops ?? stats.stops ?? 0}
            </Text>{' '}
            paradas
          </Text>
          <Text size="xs" c="dimmed">
            <Text span fw={600} c="var(--mantine-color-text)">
              {stats.demands ?? 0}
            </Text>{' '}
            demandas
          </Text>
          <Text size="xs" c="dimmed">
            <Text span fw={600} c="var(--mantine-color-text)">
              {stats.zones ?? 0}
            </Text>{' '}
            zonas
          </Text>
          <Text size="xs" c="dimmed">
            Origen: {SOURCE_LABELS[dataset.source] ?? dataset.source} · rev{' '}
            {dataset.revision}
          </Text>
        </Group>
      </Stack>
    </Card>
  );
};

export default MapDatasetCard;
