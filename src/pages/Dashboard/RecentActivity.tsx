import { useNavigate } from 'react-router-dom';
import { Badge, Card, Group, Stack, Text, ThemeIcon } from '@mantine/core';
import { Activity, CheckCircle2, Clock, XCircle, Zap } from 'lucide-react';
import type { DashboardExecution } from '../../services/types/dashboard.types';
import SectionHeader from '../../components/ui/SectionHeader';
import EmptyState from '../../components/ui/EmptyState';

interface RecentActivityProps {
  executions: DashboardExecution[];
}

const MODE_LABELS: Record<string, string> = {
  individual: 'Individual',
  // 'weighted' en BD = algoritmo ponderado con cromosoma individual
  // (alias de 'individual' en el motor v1).
  weighted: 'Individual',
  mapa: 'Mapa',
  map: 'Mapa',
};

const statusMeta = (status: string) => {
  switch (status) {
    case 'completed':
      return { label: 'Completada', color: 'green', icon: <CheckCircle2 size={12} /> };
    case 'failed':
      return { label: 'Fallida', color: 'red', icon: <XCircle size={12} /> };
    case 'running':
    case 'in_progress':
      return { label: 'En curso', color: 'yellow', icon: <Zap size={12} /> };
    case 'pending':
      return { label: 'En cola', color: 'blue', icon: <Clock size={12} /> };
    case 'cancelled':
    case 'canceled':
      return { label: 'Detenida', color: 'orange', icon: <Clock size={12} /> };
    default:
      return { label: status, color: 'gray', icon: <Clock size={12} /> };
  }
};

const RecentActivity = ({ executions }: RecentActivityProps) => {
  const navigate = useNavigate();
  const items = executions.slice(0, 5);

  return (
    <Card withBorder padding="lg" radius="lg" h="100%">
      <Stack gap="lg">
        <SectionHeader
          title="Actividad Reciente"
          description="Últimas ejecuciones del optimizador"
          icon={<Activity size={18} />}
        />
        {items.length === 0 ? (
          <EmptyState
            icon={<Activity size={22} />}
            title="Sin ejecuciones todavía"
            description="Las optimizaciones que ejecutes aparecerán aquí con su estado y fitness."
          />
        ) : (
          <Stack gap={4}>
            {items.map((execution) => {
              const meta = statusMeta(execution.status);
              return (
                <Group
                  key={execution.execution_id}
                  justify="space-between"
                  wrap="nowrap"
                  p="sm"
                  onClick={() => navigate(`/results/${execution.execution_id}`)}
                  style={{
                    borderRadius: 'var(--mantine-radius-md)',
                    border: '1px solid var(--mantine-color-default-border)',
                    transition: 'background-color 120ms ease, border-color 120ms ease, transform 120ms ease',
                    cursor: 'pointer',
                  }}
                  className="activity-row"
                >
                  <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                    <ThemeIcon variant="default" radius="md" size="sm">
                      {meta.icon}
                    </ThemeIcon>
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" fw={600} ff="monospace" truncate>
                        {execution.execution_id.slice(0, 8)}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {MODE_LABELS[execution.mode] ?? execution.mode} ·{' '}
                        {new Date(execution.timestamp).toLocaleString('es-CO', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </div>
                  </Group>
                  <Group gap="sm" wrap="nowrap">
                    {execution.best_fitness != null && (
                      <Text size="xs" c="dimmed" ff="monospace">
                        fitness {execution.best_fitness.toFixed(3)}
                      </Text>
                    )}
                    <Badge
                      size="sm"
                      variant="light"
                      color={meta.color}
                      leftSection={meta.icon}
                      radius="sm"
                    >
                      {meta.label}
                    </Badge>
                  </Group>
                </Group>
              );
            })}
          </Stack>
        )}
      </Stack>
    </Card>
  );
};

export default RecentActivity;
