import { Card, Group, SimpleGrid, Text } from '@mantine/core';
import { Cpu, HardDrive, MemoryStick } from 'lucide-react';
import { ResourceDial } from './ResourceDial';
import { fmtMb } from './statusShared.constants';
import type { SystemResources } from '../../services/types/system.types';

const dialPick = (key: 'cpu_usage' | 'memory_usage' | 'disk_usage') =>
  (r: SystemResources) => r[key];

/** Tres diales de telemetría: CPU, RAM y disco con sparkline de historia. */
const TelemetryCards = ({
  resources,
  history,
}: {
  resources: SystemResources | undefined;
  history: SystemResources[];
}) => (
  <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg">
    <Card withBorder padding="xl" radius="lg" style={{ position: 'relative', overflow: 'hidden' }}>
      <Group gap={8} mb="md">
        <Cpu size={15} style={{ color: 'var(--mantine-color-dimmed)' }} />
        <Text size="sm" fw={700}>Procesador</Text>
      </Group>
      <ResourceDial
        label="CPU"
        value={resources?.cpu_usage ?? 0}
        detail="Uso instantáneo del host"
        history={history}
        pick={dialPick('cpu_usage')}
      />
    </Card>

    <Card withBorder padding="xl" radius="lg" style={{ position: 'relative', overflow: 'hidden' }}>
      <Group gap={8} mb="md">
        <MemoryStick size={15} style={{ color: 'var(--mantine-color-dimmed)' }} />
        <Text size="sm" fw={700}>Memoria RAM</Text>
      </Group>
      <ResourceDial
        label="RAM"
        value={resources?.memory_usage ?? 0}
        detail={resources
          ? `${fmtMb(resources.memory_used_mb)} de ${fmtMb(resources.memory_total_mb)}`
          : 'Sin datos'}
        history={history}
        pick={dialPick('memory_usage')}
      />
    </Card>

    <Card withBorder padding="xl" radius="lg" style={{ position: 'relative', overflow: 'hidden' }}>
      <Group gap={8} mb="md">
        <HardDrive size={15} style={{ color: 'var(--mantine-color-dimmed)' }} />
        <Text size="sm" fw={700}>Almacenamiento</Text>
      </Group>
      <ResourceDial
        label="Disco"
        value={resources?.disk_usage ?? 0}
        detail={resources
          ? `${resources.disk_used_gb.toFixed(0)} GB de ${resources.disk_total_gb.toFixed(0)} GB`
          : 'Sin datos'}
        history={history}
        pick={dialPick('disk_usage')}
      />
    </Card>
  </SimpleGrid>
);

export default TelemetryCards;
