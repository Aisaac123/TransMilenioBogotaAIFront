import { useHistory } from '../../hooks/useHistory';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Card, Center, Group, Loader, Stack, Table, Text } from '@mantine/core';
import { CheckCircle2, CircleDashed, Clock, Eye, FileText, RefreshCw, XCircle } from 'lucide-react';
import type { Execution } from '../../services/types/optimization.types';
import PageHeader from '../../components/ui/PageHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import { History as HistoryIcon } from 'lucide-react';

const STATUS_META: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  completed: { label: 'Completado', color: 'green', icon: <CheckCircle2 size={14} /> },
  failed: { label: 'Fallido', color: 'red', icon: <XCircle size={14} /> },
  under_review: { label: 'En Revisión', color: 'yellow', icon: <Clock size={14} /> },
  applied: { label: 'Aplicado', color: 'blue', icon: <CheckCircle2 size={14} /> },
  discarded: { label: 'Descartado', color: 'gray', icon: <CircleDashed size={14} /> },
};

const getStatusMeta = (status: Execution['status']) =>
  STATUS_META[status] ?? { label: status, color: 'gray', icon: <CircleDashed size={14} /> };

const History = () => {
  const { history, isLoading, error } = useHistory();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <Center py="xl">
        <Loader size="lg" />
      </Center>
    );
  }

  if (error) {
    return (
      <Text c="red" size="sm">{error}</Text>
    );
  }

  return (
    <Stack gap="xl">
      <PageHeader
        title="Historial de Ejecuciones"
        description="Registro de todas las optimizaciones realizadas"
      />

      <Card withBorder padding="lg" radius="lg">
        <Stack gap="lg">
          <SectionHeader
            title="Ejecuciones"
            description={`${history.length} registro${history.length === 1 ? '' : 's'} en total`}
            icon={<HistoryIcon size={18} />}
          />
          {history.length === 0 ? (
            <Center py="xl">
              <Text c="dimmed" size="sm">No hay ejecuciones registradas</Text>
            </Center>
          ) : (
            <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>ID</Table.Th>
                <Table.Th>Fecha</Table.Th>
                <Table.Th>Modo</Table.Th>
                <Table.Th>Estado</Table.Th>
                <Table.Th>Duración</Table.Th>
                <Table.Th>Fitness</Table.Th>
                <Table.Th>Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {history.map((execution) => {
                const status = getStatusMeta(execution.status);
                return (
                  <Table.Tr key={execution.execution_id}>
                    <Table.Td fw={600} ff="monospace">{execution.execution_id}</Table.Td>
                    <Table.Td>{new Date(execution.timestamp).toLocaleString('es-CO')}</Table.Td>
                    <Table.Td>
                      <Badge variant="light" color="gray">{execution.mode}</Badge>
                    </Table.Td>
                    <Table.Td>
                      <Badge color={status.color} variant="light" leftSection={status.icon}>
                        {status.label}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      {execution.duration_seconds != null ? `${execution.duration_seconds.toFixed(0)}s` : 'N/A'}
                    </Table.Td>
                    <Table.Td>
                      {execution.best_fitness != null ? execution.best_fitness.toFixed(4) : 'N/A'}
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap">
                        <Button
                          size="compact-sm"
                          variant="filled"
                          leftSection={<Eye size={14} />}
                          onClick={() => navigate('/results', { state: { selectedExecutionId: execution.execution_id } })}
                        >
                          Detalles
                        </Button>
                        <Button
                          size="compact-sm"
                          variant="light"
                          color="red"
                          leftSection={<RefreshCw size={14} />}
                          onClick={() => navigate('/retrain', { state: { selectedExecutionId: execution.execution_id } })}
                        >
                          Reentrenar
                        </Button>
                        <Button
                          size="compact-sm"
                          variant="light"
                          leftSection={<FileText size={14} />}
                          onClick={() => navigate('/reports', { state: { selectedExecutionId: execution.execution_id } })}
                        >
                          Informe
                        </Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
          )}
        </Stack>
      </Card>
    </Stack>
  );
};

export default History;
