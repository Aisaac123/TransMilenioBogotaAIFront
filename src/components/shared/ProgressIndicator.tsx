import { Alert, Badge, Card, Group, Progress, Stack, Text } from '@mantine/core';
import { CheckCircle2, CircleDashed, Loader2 } from 'lucide-react';

interface ProgressIndicatorProps {
  progress: number;
  isRunning: boolean;
  isCompleted: boolean;
}

const ProgressIndicator = ({ progress, isRunning, isCompleted }: ProgressIndicatorProps) => {
  const status = isRunning ? 'running' : isCompleted ? 'completed' : 'pending';
  const statusLabel = { running: 'En Progreso', completed: 'Completado', pending: 'Pendiente' }[status];
  const statusColor = { running: 'blue', completed: 'green', pending: 'gray' }[status];
  const StatusIcon = { running: Loader2, completed: CheckCircle2, pending: CircleDashed }[status];

  return (
    <Card withBorder padding="lg" radius="md">
      <Stack gap="md">
        <Group justify="space-between">
          <Group gap="sm">
            <Text fw={700} size="lg">Progreso de Ejecución</Text>
          </Group>
          <Badge color={statusColor} variant="light" size="lg" leftSection={<StatusIcon size={14} />}>
            {statusLabel}
          </Badge>
        </Group>

        <Group justify="space-between">
          <Text size="sm" c="dimmed">Avance general</Text>
          <Text size="xl" fw={700}>{Math.round(progress)}%</Text>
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
