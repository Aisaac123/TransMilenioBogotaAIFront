import { Alert, Badge, Card, Group, Stack, Text } from '@mantine/core';
import { Activity, CheckCircle2, CircleDashed, Loader2, OctagonX, XCircle } from 'lucide-react';
import SectionHeader from '../ui/SectionHeader';
import { executionStageLabel } from '../../utils/executionStage';

interface ProgressIndicatorProps {
  progress: number;
  isRunning: boolean;
  isCompleted: boolean;
  /** Estado terminal reportado por el backend (completed/failed/cancelled). */
  terminalStatus?: string | null;
  /** Etapa de arranque del motor (boot/seeding/…); efímera, solo en inicio. */
  stage?: string | null;
}

const STATUS_META = {
  running: { label: 'En progreso', color: 'brand', icon: <Loader2 size={14} className="icon-spin" /> },
  completed: { label: 'Completado', color: 'green', icon: <CheckCircle2 size={14} /> },
  failed: { label: 'Fallida', color: 'red', icon: <XCircle size={14} /> },
  cancelled: { label: 'Detenida', color: 'orange', icon: <OctagonX size={14} /> },
  canceled: { label: 'Detenida', color: 'orange', icon: <OctagonX size={14} /> },
  pending: { label: 'Pendiente', color: 'gray', icon: <CircleDashed size={14} /> },
} as const;

const ProgressIndicator = ({ progress, isRunning, isCompleted, terminalStatus, stage }: ProgressIndicatorProps) => {
  const status = isRunning
    ? 'running'
    : terminalStatus && terminalStatus in STATUS_META
      ? (terminalStatus as keyof typeof STATUS_META)
      : isCompleted
        ? 'completed'
        : 'pending';
  const meta = STATUS_META[status];
  const stageLabel = isRunning ? executionStageLabel(stage) : null;

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <Group justify="space-between" wrap="nowrap">
          <SectionHeader title="Progreso de Ejecución" icon={<Activity size={18} />} />
          <Badge
            color={meta.color}
            variant="light"
            size="lg"
            leftSection={meta.icon}
          >
            {meta.label}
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

        {stageLabel && (
          <Group gap={6} wrap="nowrap">
            <Loader2 size={13} className="icon-spin" style={{ color: 'var(--brand)', flexShrink: 0 }} />
            <Text size="xs" c="dimmed">{stageLabel}</Text>
          </Group>
        )}

        {status === 'completed' && (
          <Alert color="green" variant="light">
            El proceso se ha completado. Puede ver los resultados en la sección de Resultados.
          </Alert>
        )}
        {status === 'failed' && (
          <Alert color="red" variant="light">
            La ejecución falló. Revisa los logs para más detalle.
          </Alert>
        )}
        {status === 'cancelled' || status === 'canceled' ? (
          <Alert color="orange" variant="light">
            La ejecución fue detenida antes de completarse.
          </Alert>
        ) : null}
      </Stack>
    </Card>
  );
};

export default ProgressIndicator;
