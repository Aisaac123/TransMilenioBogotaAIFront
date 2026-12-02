import { Button, Card, Group, Progress, Stack, Text } from '@mantine/core';
import { ArrowRight, Cpu, HardDrive, MemoryStick } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SystemStatus } from '../../services/types/dashboard.types';
import { useSystemStatus } from '../../hooks/useSystemStatus';
import SectionHeader from '../../components/ui/SectionHeader';

interface SystemStatusCardProps {
  /** Snapshot REST inicial del dashboard; el WS /ws/system lo refresca ~4s. */
  status?: SystemStatus;
}

const meterColor = (pct: number) =>
  pct >= 90 ? 'red' : pct >= 70 ? 'yellow' : 'brand';

const UsageRow = ({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) => {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div>
      <Group justify="space-between" mb={4} wrap="nowrap">
        <Group gap={6} wrap="nowrap">
          <span style={{ color: 'var(--mantine-color-dimmed)', display: 'inline-flex' }}>{icon}</span>
          <Text size="sm" fw={600}>{label}</Text>
        </Group>
        <Text size="sm" fw={700} ff="monospace" c={meterColor(pct)}>
          {pct.toFixed(0)}%
        </Text>
      </Group>
      <Progress value={pct} size="sm" radius="xl" color={meterColor(pct)} />
    </div>
  );
};

const SystemStatusCard = ({ status }: SystemStatusCardProps) => {
  const { snapshot, connected } = useSystemStatus();

  // El WS manda el snapshot cada ~4s; hasta el primero se usa el REST del dashboard.
  const live = snapshot?.resources;
  const safe = live
    ? {
        cpu_usage: live.cpu_usage,
        memory_usage: live.memory_usage,
        disk_usage: live.disk_usage,
      }
    : status ?? { cpu_usage: 0, memory_usage: 0, disk_usage: 0 };

  return (
    <Card withBorder padding="lg" radius="lg" h="100%">
      <Stack gap="lg">
        <SectionHeader
          title="Estado del Sistema"
          description="Recursos del servidor de optimización"
          icon={<Cpu size={18} />}
        />
        <Stack gap="md">
          <UsageRow icon={<Cpu size={14} />} label="CPU" value={safe.cpu_usage} />
          <UsageRow icon={<MemoryStick size={14} />} label="Memoria" value={safe.memory_usage} />
          <UsageRow icon={<HardDrive size={14} />} label="Disco" value={safe.disk_usage} />
        </Stack>
        <Group justify="space-between" wrap="nowrap">
          <Text size="xs" c="dimmed">
            {connected
              ? 'En vivo · actualización cada ~10s'
              : 'Conectando al stream en vivo…'}
          </Text>
          <Button
            component={Link}
            to="/sistema"
            size="compact-xs"
            variant="light"
            rightSection={<ArrowRight size={12} />}
          >
            Ver detalle
          </Button>
        </Group>
      </Stack>
    </Card>
  );
};

export default SystemStatusCard;
