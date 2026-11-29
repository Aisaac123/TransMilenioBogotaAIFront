import { Alert, Badge, Card, Group, Progress, Stack, Text } from '@mantine/core';
import { Activity, CheckCircle2, CircleDashed, Loader2 } from 'lucide-react';
import SectionHeader from '../ui/SectionHeader';

interface ProgressIndicatorProps {
  progress: number;
  isRunning: boolean;
  isCompleted: boolean;
}

const ProgressIndicator = ({ progress, isRunning, isCompleted }: ProgressIndicatorProps) => {
  const status = isRunning ? 'running' : isCompleted ? 'completed' : 'pending';
  const statusLabel = { running: 'En Progreso', completed: 'Completado', pending: 'Pendiente' }[status];
  const statusColor = { running: 'brand', completed: 'green', pending: 'gray' }[status];
  const StatusIcon = { running: Loader2, completed: CheckCircle2, pending: CircleDashed }[status];

  return (
    <Card withBorder padding="lg" radius="lg">
      <Stack gap="lg">
        <Group justify="space-between" wrap="nowrap">
          <SectionHeader title="Progreso de Ejecución" icon={<Activity size={18} />} />
          <Badge color={statusColor} variant="light" size="lg" leftSection={<StatusIcon size={14} />}>
            {statusLabel}
          </Badge>
        </Group>

        <Group justify="space-between" align="baseline">
          <Text size="sm" c="dimmed">Avance general</Text>
          <Text
            ff="Space Grotesk, Inter, sans-serif"
            fw={700}
            style={{ fontSize: '1.75rem', lineHeight: 1, letterSpacing: '-0.02em' }}
          >
            {Math.round(progress)}%
          </Text>
        </Group>

        <Progress
          value={progress}
          size="lg"
          radius="xl"
          animated={isRunning}
          color={statusColor}
        />

        {isCompleted && (
          <Alert color="green" variant="light">
            El proceso se ha completado. Puede ver los resultados en la sección de Resultados.
          </Alert>
        )}
      </Stack>
    </Card>
  );
};

export default ProgressIndicator;
