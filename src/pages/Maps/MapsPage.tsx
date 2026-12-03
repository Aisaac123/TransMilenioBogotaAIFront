import { useState } from 'react';
import {
  Button,
  Card,
  Center,
  Loader,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  Boxes,
  Database,
  Flame,
  Map as MapIcon,
  Plus,
  Users,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import { useMapDatasets } from '../../hooks/useMapDatasets';
import MapDatasetCard from './MapDatasetCard';
import MapDatasetForm from './MapDatasetForm';

/** Listado de datasets del editor de mapas (Fase 1 del plan). */
const MapsPage = () => {
  const {
    datasets,
    activeDataset,
    isLoading,
    error,
    refresh,
    create,
  } = useMapDatasets();
  const [formOpened, setFormOpened] = useState(false);

  const totalStops = datasets.reduce(
    (acc, d) => acc + (d.stats_json?.active_stops ?? d.stats_json?.stops ?? 0),
    0,
  );
  const totalZones = datasets.reduce(
    (acc, d) => acc + (d.stats_json?.zones ?? 0),
    0,
  );

  return (
    <Stack gap="lg">
      <PageHeader
        title="Mapas"
        description="Datasets editables de paradas, demanda y zonas para el motor de optimización."
        actions={
          <Button
            leftSection={<Plus size={16} />}
            onClick={() => setFormOpened(true)}
          >
            Nuevo dataset
          </Button>
        }
      />

      {error && (
        <Text c="red" size="sm">
          {error}
        </Text>
      )}

      {isLoading ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : datasets.length === 0 ? (
        <Card withBorder padding="xl" radius="lg" className="section-card">
          <EmptyState
            icon={<MapIcon size={24} />}
            title="Sin datasets todavía"
            description="Crea el primero o importa los datos procesados del ETL."
          />
        </Card>
      ) : (
        <>
          {/* Resumen global */}
          <div className="ws-summary">
            <SummaryTile
              icon={<Database size={16} />}
              value={datasets.length}
              label="Datasets"
            />
            <SummaryTile
              icon={<Users size={16} />}
              value={totalStops.toLocaleString('es-CO')}
              label="Paradas totales"
            />
            <SummaryTile
              icon={<Boxes size={16} />}
              value={totalZones.toLocaleString('es-CO')}
              label="Zonas totales"
            />
            <SummaryTile
              icon={<Flame size={16} />}
              value={activeDataset?.name ?? 'Ninguno'}
              label="Dataset activo del GA"
              highlight={!!activeDataset}
            />
          </div>

          <SimpleGrid cols={{ base: 1, md: 2, xl: 3 }} spacing="md">
            {datasets.map((d) => (
              <MapDatasetCard
                key={d.id}
                dataset={d}
                isActive={activeDataset?.id === d.id}
                onChanged={refresh}
                onError={() => notifications.show({
                  color: 'red',
                  title: 'Error',
                  message: 'No se pudo completar la operación.',
                })}
              />
            ))}
          </SimpleGrid>
        </>
      )}

      <MapDatasetForm
        opened={formOpened}
        onClose={() => setFormOpened(false)}
        datasets={datasets}
        onSubmit={create}
      />
    </Stack>
  );
};

const SummaryTile = ({
  icon,
  value,
  label,
  highlight = false,
}: {
  icon: React.ReactNode;
  value: React.ReactNode;
  label: string;
  highlight?: boolean;
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '12px 16px',
      borderRadius: 14,
      border: '1px solid var(--input-border)',
      background: 'color-mix(in srgb, var(--mantine-color-body) 82%, transparent)',
      backdropFilter: 'blur(10px)',
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 36,
        height: 36,
        borderRadius: 10,
        flexShrink: 0,
        color: highlight ? 'var(--brand)' : 'var(--mantine-color-dimmed)',
        background: highlight
          ? 'color-mix(in srgb, var(--brand) 14%, transparent)'
          : 'color-mix(in srgb, var(--mantine-color-default) 70%, transparent)',
        border: '1px solid var(--input-border)',
      }}
    >
      {icon}
    </div>
    <div style={{ minWidth: 0 }}>
      <div
        style={{
          fontSize: 17,
          fontWeight: 700,
          lineHeight: 1.1,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          maxWidth: 220,
        }}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: 11,
          color: 'var(--mantine-color-dimmed)',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        }}
      >
        {label}
      </div>
    </div>
  </div>
);

export default MapsPage;
