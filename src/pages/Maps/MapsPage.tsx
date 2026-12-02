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
import { Map as MapIcon, Plus } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import SectionHeader from '../../components/ui/SectionHeader';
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
          <SectionHeader
            title="Tus datasets"
            description={`${datasets.length} dataset${datasets.length === 1 ? '' : 's'} · el activo alimenta el GA`}
          />
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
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

export default MapsPage;
