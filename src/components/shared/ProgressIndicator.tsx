import { Alert, Badge, Card, Group, Stack, Text } from '@mantine/core';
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

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <Group justify="space-between" wrap="nowrap">
          <SectionHeader title="Progreso de Ejecución" icon={<Activity size={18} />} />
          <Badge
            color={statusColor}
            variant="light"
            size="lg"
            leftSection={
              status === 'running' ? (
                <Loader2 size={14} className="icon-spin" />
              ) : status === 'completed' ? (
                <CheckCircle2 size={14} />
              ) : (
                <CircleDashed size={14} />
              )
            }
          >
            {statusLabel}
          </Badge>
        </Group>

        <Group justify="space-between" align="baseline">
          <Text size="sm" c="dimmed">Avance general</Text>
          <Text className="stat-value" style={{ fontSize: '1.75rem', lineHeight: 1 }}>
            {Math.round(progress)}%
          </Text>
        </Group>

        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="progress-fill"
            data-state={status}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>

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
