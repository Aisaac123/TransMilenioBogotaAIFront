import { useEffect } from 'react';
import { Badge, Card, SimpleGrid, Stack, Text } from '@mantine/core';
import { Info } from 'lucide-react';
import ProgressIndicator from '../../components/shared/ProgressIndicator';
import ExecutionLogs from '../../components/shared/ExecutionLogs';
import SectionHeader from '../../components/ui/SectionHeader';
import { useExecutionLiveStatus } from '../../hooks/useExecutionLiveStatus';
import { useExecutionLogs } from '../../hooks/useExecutionLogs';
import type { ExecutionInfo } from '../../services/types/optimization.types';
import { ALGORITHM_LABELS, MODE_LABELS } from './executionLabels';

interface ExecutionLivePanelProps {
  execution: ExecutionInfo;
  /** Se invoca una vez cuando el estado en vivo llega a un terminal. */
  onTerminalStatus?: (status: string) => void;
}

const ACTIVE_STATUSES = new Set(['pending', 'running']);

const formatDate = (dateString?: string) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleString('es-CO');
};

/**
 * Vista de una ejecución que aún no termina (o terminó sin resultados):
 * progreso en vivo por WS, etapa del pipeline, mini-barras por franja y
 * consola de logs — en vez de la tabla de KPIs, que solo tiene sentido
 * cuando la ejecución completó.
 */
const ExecutionLivePanel = ({ execution, onTerminalStatus }: ExecutionLivePanelProps) => {
  const { status } = useExecutionLiveStatus(execution.execution_id);
  const { logs } = useExecutionLogs(
    execution.execution_id,
    ACTIVE_STATUSES.has(status?.status ?? execution.status),
  );

  // Mientras el WS no responde se usa lo persistido en la BD; cuando llega
  // el primer snapshot pasa a ser la fuente (progreso/etapa/workers vivos).
  const effectiveStatus = status?.status ?? execution.status;
  const isActive = ACTIVE_STATUSES.has(effectiveStatus);
  const progress = status?.progress ?? execution.progress ?? 0;
  const terminalStatus = isActive ? null : effectiveStatus;

  // Avisar una sola vez al padre cuando la ejecución toca estado terminal:
  // Results lo usa para recargar y mostrar los resultados sin recargar la página.
  useEffect(() => {
    if (terminalStatus) onTerminalStatus?.(terminalStatus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terminalStatus]);
  const generation = status?.current_generation;
  const totalGenerations = status?.total_generations;
  const currentSlot = status?.current_time_slot;
  const totalSlots = status?.total_time_slots;

  const tiles = [
    { label: 'ID de Ejecución', value: execution.execution_id, mono: true },
    { label: 'Modo', value: MODE_LABELS[execution.mode] ?? execution.mode },
    {
      label: 'Algoritmo',
      value: '',
      node: (
        <Badge
          color={execution.algorithm_mode === 'weighted' || !execution.algorithm_mode ? 'gray' : 'brand'}
          variant="light"
          size="sm"
          radius="sm"
        >
          {ALGORITHM_LABELS[execution.algorithm_mode ?? 'weighted'] ?? execution.algorithm_mode}
        </Badge>
      ),
    },
    { label: 'Fecha de Inicio', value: formatDate(execution.started_at) },
    {
      label: 'Generación actual',
      value: generation != null
        ? `${generation} / ${totalGenerations ?? '…'}`
        : '—',
    },
    {
      label: 'Franja actual',
      value: currentSlot != null
        ? `${currentSlot} / ${totalSlots ?? '…'}`
        : '—',
    },
    {
      label: 'Tareas de franja',
      value: status?.workers?.length != null ? String(status.workers.length) : '—',
    },
  ];

  return (
    <Stack gap="lg">
      <ProgressIndicator
        progress={progress}
        isRunning={effectiveStatus === 'running'}
        isCompleted={false}
        terminalStatus={terminalStatus}
        stage={status?.stage}
        workers={status?.workers}
        executionId={execution.execution_id}
      />

      <Card withBorder padding="lg" radius="lg" className="section-card">
        <Stack gap="md">
          <SectionHeader title="Información de la Ejecución" icon={<Info size={18} />} />
          <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} spacing="sm">
            {tiles.map((tile) => (
              <div key={tile.label} className="spec-tile">
                <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }} mb={2}>
                  {tile.label}
                </Text>
                {tile.node ?? (
                  <Text size="sm" fw={600} ff={tile.mono ? 'monospace' : undefined} style={{ wordBreak: 'break-word' }}>
                    {tile.value}
                  </Text>
                )}
              </div>
            ))}
          </SimpleGrid>
        </Stack>
      </Card>

      {isActive && <ExecutionLogs logs={logs} />}
    </Stack>
  );
};

export default ExecutionLivePanel;
