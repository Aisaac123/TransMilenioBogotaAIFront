import { Card, Group, Progress, SimpleGrid, Stack, Text, ThemeIcon } from '@mantine/core';
import { Activity, Cpu, HardDrive } from 'lucide-react';
import type { SystemStatus as SystemStatusData } from '../../services/types/dashboard.types';
import SectionHeader from '../../components/ui/SectionHeader';

interface SystemStatusProps {
  status: SystemStatusData;
}

interface MetricProps {
  label: string;
  value: number;
  icon: React.ReactNode;
}

const Metric = ({ label, value, icon }: MetricProps) => (
  <Stack gap="sm" p="sm" style={{ borderRadius: 'var(--mantine-radius-md)', border: '1px solid var(--mantine-color-default-border)' }}>
    <Group justify="space-between">
      <Group gap="xs">
        <ThemeIcon variant="default" size="sm" radius="sm">
          {icon}
        </ThemeIcon>
        <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }}>{label}</Text>
      </Group>
      <Text size="sm" fw={700}>{value.toFixed(0)}%</Text>
    </Group>
    <Progress
      value={value}
      size="sm"
      radius="xl"
      color={value > 85 ? 'red' : value > 60 ? 'yellow' : 'gray'}
    />
  </Stack>
);

const SystemStatus = ({ status }: SystemStatusProps) => {
  return (
    <Card withBorder padding="lg" radius="lg">
      <Stack gap="lg">
        <SectionHeader title="Estado del Sistema" icon={<Cpu size={18} />} />
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          <Metric label="CPU" value={status.cpu_usage} icon={<Cpu size={14} />} />
          <Metric label="Memoria" value={status.memory_usage} icon={<Activity size={14} />} />
          <Metric label="Disco" value={status.disk_usage} icon={<HardDrive size={14} />} />
        </SimpleGrid>
      </Stack>
    </Card>
  );
};

export default SystemStatus;
