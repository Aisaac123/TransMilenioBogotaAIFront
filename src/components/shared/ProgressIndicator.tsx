import { Alert, Badge, Button, Card, Group, Stack, Text, Tooltip } from '@mantine/core';
import { useNavigate } from 'react-router-dom';
import { Activity, CheckCircle2, CircleDashed, Loader2, OctagonX, XCircle } from 'lucide-react';
import SectionHeader from '../ui/SectionHeader';
import { executionStageLabel } from '../../utils/executionStage';
import type { ExecutionWorkerProgress } from '../../services/types/optimization.types';

interface ProgressIndicatorProps {
  progress: number;
  isRunning: boolean;
  isCompleted: boolean;
  /** Estado terminal reportado por el backend (completed/failed/cancelled). */
  terminalStatus?: string | null;
  /** Etapa del pipeline (queued/loading_data/evolving/…); ver executionStage. */
  stage?: string | null;
  /** Progreso por tarea de franja (modo slots); una mini-barra por worker. */
  workers?: ExecutionWorkerProgress[] | null;
  /** ID de la ejecución: habilita el botón "Ver resultados" al completar. */
  executionId?: string | null;
}

const STATUS_META = {
  running: { label: 'En progreso', color: 'brand', icon: <Loader2 size={14} className="icon-spin" /> },
  completed: { label: 'Completado', color: 'green', icon: <CheckCircle2 size={14} /> },
  failed: { label: 'Fallida', color: 'red', icon: <XCircle size={14} /> },
  cancelled: { label: 'Detenida', color: 'orange', icon: <OctagonX size={14} /> },
  canceled: { label: 'Detenida', color: 'orange', icon: <OctagonX size={14} /> },
  pending: { label: 'Pendiente', color: 'gray', icon: <CircleDashed size={14} /> },
} as const;

/** "Franja 0 · R3" — misma convención que el gráfico de evolución Pareto. */
const workerLabel = (w: ExecutionWorkerProgress): string => {
  const parts: string[] = [];
  if (w.slot != null) parts.push(`Franja ${w.slot}`);
  if (w.route != null) parts.push(`R${w.route}`);
  return parts.length ? parts.join(' · ') : 'Worker';
};

const WorkerBars = ({ workers }: { workers: ExecutionWorkerProgress[] }) => {
  const sorted = [...workers].sort(
    (a, b) => (a.slot ?? 0) - (b.slot ?? 0) || (a.route ?? 0) - (b.route ?? 0),
  );
  return (
    <Stack gap={6}>
      <Text size="xs" c="dimmed">
        Progreso por franja ({sorted.length} tarea{sorted.length === 1 ? '' : 's'})
      </Text>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 10px' }}>
        {sorted.map((w, i) => {
          const pct = Math.min(100, Math.max(0, w.progress ?? 0));
          const gen = w.generation != null && w.total_generations != null
            ? ` · gen ${w.generation}/${w.total_generations}`
            : '';
          return (
            <Tooltip
              key={`${w.slot ?? 'x'}-${w.route ?? 'x'}-${i}`}
              label={`${workerLabel(w)} — ${Math.round(pct)}%${gen}`}
              withArrow
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, minWidth: 0 }}>
                <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                  {workerLabel(w)}
                </Text>
                <div
                  className="progress-track"
                  style={{ width: 56, height: 6, flexShrink: 0 }}
                  role="progressbar"
                  aria-valuenow={Math.round(pct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="progress-fill"
                    data-state="running"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </Tooltip>
          );
        })}
      </div>
    </Stack>
  );
};

const ProgressIndicator = ({ progress, isRunning, isCompleted, terminalStatus, stage, workers, executionId }: ProgressIndicatorProps) => {
  const navigate = useNavigate();
  const status = isRunning
    ? 'running'
    : terminalStatus && terminalStatus in STATUS_META
      ? (terminalStatus as keyof typeof STATUS_META)
      : isCompleted
        ? 'completed'
        : 'pending';
  const meta = STATUS_META[status];
  // La etapa también aplica en 'pending': 'queued' es justamente la etapa
  // de espera en cola — sin esto el badge decía "Pendiente" sin contexto.
  const stageLabel = (isRunning || status === 'pending') ? executionStageLabel(stage) : null;
  const showWorkers = isRunning && !!workers?.length;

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

        {showWorkers && <WorkerBars workers={workers} />}

        {stageLabel && (
          <Group gap={6} wrap="nowrap">
            <Loader2 size={13} className="icon-spin" style={{ color: 'var(--brand)', flexShrink: 0 }} />
            <Text size="xs" c="dimmed">{stageLabel}</Text>
          </Group>
        )}

        {status === 'completed' && (
          <Alert
            color="green"
            variant="light"
            title="Ejecución completada"
          >
            <Group justify="space-between" wrap="wrap" gap="sm">
              <Text size="sm">
                {executionId
                  ? 'El proceso terminó. Ya puedes consultar los resultados.'
                  : 'El proceso se ha completado.'}
              </Text>
              {executionId && (
                <Button
                  size="compact-sm"
                  variant="light"
                  color="green"
                  onClick={() => navigate(`/results/${executionId}`)}
                >
                  Ver resultados
                </Button>
              )}
            </Group>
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
