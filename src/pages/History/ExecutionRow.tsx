import { Badge, Button, Group, Progress, Stack, Table, Text } from '@mantine/core';
import { Eye, FileText, ListTree, RefreshCw, Square, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { ExecutionSummary } from '../../services/types/history.types';
import {
  ACTIVE_STATUSES,
  ALGORITHM_LABELS,
  getStatusMeta,
  MODE_LABELS,
} from './historyLabels';

interface ExecutionRowProps {
  execution: ExecutionSummary;
  isFocused: boolean;
  cancelling: boolean;
  deleting: boolean;
  onShowLogs: (executionId: string) => void;
  onCancel: (executionId: string) => void;
  onDelete: (executionId: string) => void;
  /** Nombre del dataset de mapas usado; null = datos ETL globales. */
  datasetName?: string | null;
  rowRef: (el: HTMLTableRowElement | null) => void;
}

/** Fila del historial: estado, progreso, fitness/HV y acciones. */
const ExecutionRow = ({
  execution,
  isFocused,
  cancelling,
  deleting,
  onShowLogs,
  onCancel,
  onDelete,
  datasetName,
  rowRef,
}: ExecutionRowProps) => {
  const navigate = useNavigate();
  const status = getStatusMeta(execution.status);
  const fitness = execution.best_fitness;
  const isActive = ACTIVE_STATUSES.has(execution.status);
  const progress = execution.progress ?? 0;
  const genLabel = execution.current_generation != null && execution.total_generations != null
    ? ` · gen ${execution.current_generation}/${execution.total_generations}`
    : '';

  return (
    <Table.Tr
      ref={rowRef}
      style={
        isFocused
          ? { background: 'var(--brand-soft)', boxShadow: 'inset 3px 0 0 var(--brand)' }
          : undefined
      }
    >
      <Table.Td>
        <Text size="sm" fw={600} ff="monospace">
          {execution.execution_id.slice(0, 13)}
        </Text>
      </Table.Td>
      <Table.Td>
        <Text size="sm" c="dimmed">
          {new Date(execution.timestamp).toLocaleString('es-CO', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </Table.Td>
      <Table.Td>
        <Badge variant="light" color="gray" size="sm" radius="sm">
          {MODE_LABELS[execution.mode] ?? execution.mode}
        </Badge>
      </Table.Td>
      <Table.Td>
        <Text size="sm" c={datasetName ? undefined : 'dimmed'}>
          {datasetName ?? 'ETL global'}
        </Text>
      </Table.Td>
      <Table.Td>
        <Text size="sm" c="dimmed">
          {execution.algorithm_mode
            ? (ALGORITHM_LABELS[execution.algorithm_mode] ?? execution.algorithm_mode)
            : '—'}
        </Text>
      </Table.Td>
      <Table.Td>
        <Badge color={status.color} variant="light" size="sm" radius="sm" leftSection={status.icon}>
          {status.label}
        </Badge>
      </Table.Td>
      <Table.Td w={180}>
        {isActive ? (
          <Stack gap={2}>
            <Progress
              value={progress}
              size="sm"
              radius="sm"
              animated={execution.status === 'running'}
              color={execution.status === 'pending' ? 'blue' : 'yellow'}
            />
            <Text size="xs" c="dimmed" ff="monospace">
              {execution.status === 'pending'
                ? 'en cola…'
                : `${progress}%${genLabel}`}
            </Text>
          </Stack>
        ) : execution.status === 'completed' ? (
          <Text size="xs" c="dimmed" ff="monospace">100%</Text>
        ) : (
          <Text size="xs" c="dimmed">—</Text>
        )}
      </Table.Td>
      <Table.Td>
        <Text size="sm" ff="monospace" c="dimmed">
          {execution.duration_seconds != null ? `${execution.duration_seconds.toFixed(0)}s` : 'N/A'}
        </Text>
      </Table.Td>
      <Table.Td>
        {execution.algorithm_mode === 'nsga2' || execution.algorithm_mode === 'nsga3' ? (
          // NSGA optimiza el frente de Pareto: el fitness escalar
          // es un subproducto sin escala comparable — la métrica
          // real de convergencia es el hipervolumen.
          <Group gap={6} wrap="nowrap">
            {execution.hypervolume != null && (
              <Text size="xs" fw={700} ff="monospace" c="brand">
                HV {execution.hypervolume.toFixed(3)}
              </Text>
            )}
            {fitness != null && (
              <Text size="xs" c="dimmed" ff="monospace">
                f {fitness.toFixed(3)}
              </Text>
            )}
            {execution.hypervolume == null && fitness == null && (
              <Text size="sm" c="dimmed">N/A</Text>
            )}
          </Group>
        ) : fitness != null ? (
          <Group gap="xs" wrap="nowrap">
            <div className="fitness-meter">
              <span style={{ width: `${Math.min(100, Math.max(4, fitness * 100))}%` }} />
            </div>
            <Text size="xs" fw={600} ff="monospace">
              {fitness.toFixed(3)}
            </Text>
          </Group>
        ) : (
          <Text size="sm" c="dimmed">N/A</Text>
        )}
      </Table.Td>
      <Table.Td>
        <Group gap="xs" wrap="nowrap">
          <Button
            size="compact-sm"
            variant="subtle"
            leftSection={<ListTree size={14} />}
            onClick={() => onShowLogs(execution.execution_id)}
          >
            Logs
          </Button>
          {isActive && (
            <Button
              size="compact-sm"
              variant="light"
              color="red"
              leftSection={<Square size={14} />}
              loading={cancelling}
              onClick={() => onCancel(execution.execution_id)}
            >
              Detener
            </Button>
          )}
          <Button
            size="compact-sm"
            variant="filled"
            leftSection={<Eye size={14} />}
            onClick={() => navigate(`/results/${execution.execution_id}`)}
          >
            Detalles
          </Button>
          <Button
            size="compact-sm"
            variant="light"
            leftSection={<RefreshCw size={14} />}
            onClick={() => navigate('/retrain', { state: { selectedExecutionId: execution.execution_id } })}
          >
            Reentrenar
          </Button>
          <Button
            size="compact-sm"
            variant="subtle"
            color="red"
            loading={deleting}
            leftSection={<Trash2 size={14} />}
            onClick={() => onDelete(execution.execution_id)}
          >
            Eliminar
          </Button>
          <Button
            size="compact-sm"
            variant="subtle"
            leftSection={<FileText size={14} />}
            onClick={() => navigate('/reports', { state: { selectedExecutionId: execution.execution_id } })}
          >
            Informe
          </Button>
        </Group>
      </Table.Td>
    </Table.Tr>
  );
};

export default ExecutionRow;
