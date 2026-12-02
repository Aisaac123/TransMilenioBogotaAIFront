import { Badge, Card, Divider, Group, Table, Text } from '@mantine/core';
import { Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import SectionHeader from '../../components/ui/SectionHeader';
import {
  ALGORITHM_LABELS,
  MODE_LABELS,
  STATUS_COLOR,
  STATUS_LABELS,
} from './statusShared.constants';
import type { SystemExecution } from '../../services/types/system.types';

/** Tabla de ejecuciones activas con progreso y workers en vivo. */
const ActiveExecutionsTable = ({ executions }: { executions: SystemExecution[] }) => {
  const navigate = useNavigate();

  return (
    <Card withBorder padding="xl" radius="lg">
      <SectionHeader
        title="Ejecuciones Activas"
        description="Monitoreo por ejecución: progreso y workers asignados en tiempo real"
        icon={<Activity size={18} />}
      />
      <Divider my="md" />
      {executions.length === 0 ? (
        <Text size="sm" c="dimmed" ta="center" py="xl">
          No hay ejecuciones en curso — el pool está en espera.
        </Text>
      ) : (
        <Table highlightOnHover verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Ejecución</Table.Th>
              <Table.Th>Modo</Table.Th>
              <Table.Th>Algoritmo</Table.Th>
              <Table.Th>Estado</Table.Th>
              <Table.Th>Progreso</Table.Th>
              <Table.Th>Generación</Table.Th>
              <Table.Th>Workers</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {executions.map((e) => (
              <Table.Tr
                key={e.execution_id}
                onClick={() => navigate(`/history?exec=${e.execution_id}`)}
                style={{ cursor: 'pointer' }}
                title="Ver en el historial"
              >
                <Table.Td>
                  <Text size="sm" ff="monospace" fw={600}>{e.execution_id.slice(0, 8)}…</Text>
                </Table.Td>
                <Table.Td>
                  {e.mode ? (
                    <Badge size="sm" variant="light" color="gray" radius="sm">
                      {MODE_LABELS[e.mode] ?? e.mode}
                    </Badge>
                  ) : (
                    <Text size="sm" c="dimmed">—</Text>
                  )}
                </Table.Td>
                <Table.Td>
                  {e.algorithm_mode ? (
                    <Badge size="sm" variant="outline" color="gray" radius="sm">
                      {ALGORITHM_LABELS[e.algorithm_mode] ?? e.algorithm_mode}
                    </Badge>
                  ) : (
                    <Text size="sm" c="dimmed">—</Text>
                  )}
                </Table.Td>
                <Table.Td>
                  <Badge size="sm" variant="dot" color={STATUS_COLOR[e.status] ?? 'gray'}>
                    {STATUS_LABELS[e.status] ?? e.status}
                  </Badge>
                </Table.Td>
                <Table.Td>
                  <Group gap="xs" wrap="nowrap" w={170}>
                    <div
                      style={{
                        flex: 1,
                        height: 6,
                        borderRadius: 3,
                        background: 'var(--mantine-color-default-hover)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${e.progress ?? 0}%`,
                          height: '100%',
                          borderRadius: 3,
                          background: 'var(--brand)',
                          transition: 'width 0.6s ease',
                          boxShadow: '0 0 8px var(--brand-glow)',
                        }}
                      />
                    </div>
                    <Text size="xs" ff="monospace" w={36} ta="right">
                      {e.progress ?? 0}%
                    </Text>
                  </Group>
                </Table.Td>
                <Table.Td>
                  <Text size="sm" ff="monospace">
                    {e.current_generation != null
                      ? `${e.current_generation}/${e.total_generations ?? '?'}`
                      : '—'}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Text size="sm" ff="monospace">
                    {e.workers_held != null
                      ? `${e.workers_held}/${e.workers_desired ?? '?'}`
                      : '—'}
                  </Text>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </Card>
  );
};

export default ActiveExecutionsTable;
