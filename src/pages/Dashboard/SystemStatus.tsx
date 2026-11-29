import { Card, Group, Progress, SimpleGrid, Stack, Text, ThemeIcon } from '@mantine/core';
import { Activity, Cpu, HardDrive } from 'lucide-react';
import type { SystemStatus as SystemStatusData } from '../../services/types/dashboard.types';

interface SystemStatusProps {
  status: SystemStatusData;
}

interface MetricProps {
  label: string;
  value: number;
  icon: React.ReactNode;
}

const Metric = ({ label, value, icon }: MetricProps) => (
  <Stack gap="xs">
    <Group gap="xs">
      <ThemeIcon variant="light" size="sm" radius="md">
        {icon}
      </ThemeIcon>
      <Text size="sm" fw={600}>{label}</Text>
    </Group>
    <Group gap="sm" wrap="nowrap">
      <Progress value={value} size="sm" radius="xl" style={{ flex: 1 }} />
      <Text size="xs" fw={700} w={36} ta="right">{value.toFixed(0)}%</Text>
    </Group>
  </Stack>
);

const SystemStatus = ({ status }: SystemStatusProps) => {
  return (
    <Card withBorder padding="lg" radius="md">
      <Stack gap="md">
        <Text fw={700} size="lg">Estado del Sistema</Text>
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
