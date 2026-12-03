import { Badge, Button, Card, Group, Menu, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate } from 'react-router-dom';
import {
  Boxes,
  Copy,
  Flame,
  Hexagon,
  MapPin,
  MapPinned,
  MoreVertical,
  Package,
  Trash2,
  Users,
} from 'lucide-react';
import type { MapDataset } from '../../services/types/maps.types';
import { mapsApi } from '../../services/api/mapsApi';
import { SOURCE_LABELS, STATUS_META } from './mapMeta';

interface MapDatasetCardProps {
  dataset: MapDataset;
  isActive: boolean;
  onChanged: () => void;
  onError: (message: string) => void;
}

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
    <Card
      withBorder
      padding={0}
      radius="lg"
      className="section-card dataset-card"
      style={{ overflow: 'hidden' }}
    >
      {/* Franja de estado */}
      <div
        style={{
          height: 4,
          background: `var(--mantine-color-${status.color}-5, var(--brand))`,
          opacity: 0.85,
        }}
      />

      <Stack gap="md" p="lg">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
            <div className="ws-ds-icon" style={{ width: 38, height: 38 }}>
              <MapPinned size={18} />
            </div>
            <Stack gap={2} style={{ minWidth: 0 }}>
              <Group gap="xs" wrap="wrap">
                <Text fw={700} size="md" truncate>
                  {dataset.name}
                </Text>
                <Badge color={status.color} variant="light" size="sm">
                  {status.label}
                </Badge>
              </Group>
              {dataset.description && (
                <Text size="xs" c="dimmed" lineClamp={1}>
                  {dataset.description}
                </Text>
              )}
            </Stack>
          </Group>

          <Menu shadow="md" width={210} position="bottom-end">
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

        {isActive && (
          <Badge
            color="green"
            variant="filled"
            size="sm"
            leftSection={<Flame size={11} />}
            style={{ alignSelf: 'flex-start' }}
          >
            Dataset activo del motor de optimización
          </Badge>
        )}

        {/* Stats */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 8,
          }}
        >
          <StatTile
            icon={<Users size={13} />}
            value={(stats.active_stops ?? stats.stops ?? 0).toLocaleString('es-CO')}
            label="Paradas"
          />
          <StatTile
            icon={<Boxes size={13} />}
            value={(stats.demands ?? 0).toLocaleString('es-CO')}
            label="Demandas"
          />
          <StatTile
            icon={<Hexagon size={13} />}
            value={(stats.zones ?? 0).toLocaleString('es-CO')}
            label="Zonas"
          />
        </div>

        <Group justify="space-between" wrap="nowrap">
          <Text size="xs" c="dimmed">
            {SOURCE_LABELS[dataset.source] ?? dataset.source} · rev{' '}
            {dataset.revision}
          </Text>
          <Button
            size="sm"
            leftSection={<MapPinned size={14} />}
            onClick={() => navigate(`/mapas/${dataset.id}`)}
          >
            Abrir editor
          </Button>
        </Group>
      </Stack>
    </Card>
  );
};

const StatTile = ({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: string;
  label: string;
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '7px 10px',
      borderRadius: 10,
      border: '1px solid var(--input-border)',
      background: 'color-mix(in srgb, var(--mantine-color-default) 55%, transparent)',
    }}
  >
    <span style={{ color: 'var(--brand)', display: 'flex' }}>{icon}</span>
    <div style={{ lineHeight: 1.15 }}>
      <div style={{ fontSize: 13, fontWeight: 700 }}>{value}</div>
      <div style={{ fontSize: 10, color: 'var(--mantine-color-dimmed)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
        {label}
      </div>
    </div>
  </div>
);

export default MapDatasetCard;
