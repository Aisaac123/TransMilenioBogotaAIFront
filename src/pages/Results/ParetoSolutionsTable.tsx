import {
  Badge,
  Card,
  Group,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { objectiveLabel } from '../../components/charts/objectiveLabels';
import { isPeakCell, PEAK_COLOR, type ObjectivePeak } from '../../utils/pareto';
import { slotLabel } from '../../utils/format';
import type { ParetoSolution } from '../../services/types/optimization.types';

interface ParetoSolutionsTableProps {
  solutions: ParetoSolution[];
  objectiveNames: string[];
  peaks: ObjectivePeak[];
  onSelect: (rowIdx: number) => void;
}

/** Tabla comparativa de todas las soluciones rankeadas por TOPSIS. */
const ParetoSolutionsTable = ({ solutions, objectiveNames, peaks, onSelect }: ParetoSolutionsTableProps) => (
  <Card withBorder padding="lg" radius="lg">
    <Stack gap="md">
      <div>
        <Title order={4}>Comparativa de soluciones</Title>
        <Text size="sm" c="dimmed" mt={2}>
          Todas las soluciones evaluadas con su puntaje en cada objetivo. Las no dominadas
          (esmeralda) no están superadas en ningún criterio; las demás quedan dominadas.
        </Text>
      </div>
      <Table.ScrollContainer minWidth={900}>
      <Table striped highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Rank</Table.Th>
            <Table.Th>No dominada</Table.Th>
            <Table.Th>Franja</Table.Th>
            <Table.Th>Paradas</Table.Th>
            <Table.Th>Fitness</Table.Th>
            <Table.Th>Distancia (km)</Table.Th>
            <Table.Th>Demanda</Table.Th>
            <Table.Th>TOPSIS</Table.Th>
            {objectiveNames.map((n) => (
              <Table.Th key={n}>{objectiveLabel(n)}</Table.Th>
            ))}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {solutions.map((s: ParetoSolution, rowIdx: number) => (
            <Table.Tr
              key={`${s.slot}-${s.route_index}-${s.rank}`}
              onClick={() => onSelect(rowIdx)}
              style={{ cursor: 'pointer' }}
            >
              <Table.Td>
                <Badge size="sm" variant="light" color={s.rank <= 3 ? 'yellow' : 'gray'}>
                  #{s.rank}
                </Badge>
              </Table.Td>
              <Table.Td>
                {s.is_pareto ? (
                  <Badge size="sm" color="brand" variant="filled" radius="sm">No dominada</Badge>
                ) : (
                  <Badge size="sm" color="gray" variant="light" radius="sm">Dominada</Badge>
                )}
              </Table.Td>
              <Table.Td>{s.slot != null ? slotLabel(s.slot) : '—'}</Table.Td>
              <Table.Td>{s.stops?.length ?? 0}</Table.Td>
              <Table.Td>{s.fitness?.toFixed(3) ?? '—'}</Table.Td>
              <Table.Td>{s.total_distance?.toFixed(1) ?? '—'}</Table.Td>
              <Table.Td>{s.total_demand?.toFixed(0) ?? '—'}</Table.Td>
              <Table.Td>
                {s.topsis_score != null ? (
                  <Group gap={8} wrap="nowrap">
                    <div className="fitness-meter" style={{ width: 64 }}>
                      <span style={{ width: `${Math.min(100, Math.max(0, s.topsis_score * 100))}%` }} />
                    </div>
                    <Text size="xs" ff="monospace" fw={600}>
                      {s.topsis_score.toFixed(3)}
                    </Text>
                  </Group>
                ) : '—'}
              </Table.Td>
              {objectiveNames.map((n) => {
                const v = s.objective_vector?.[n];
                const isPeak = isPeakCell(peaks, n, rowIdx, v);
                return (
                  <Table.Td
                    key={n}
                    style={isPeak ? { color: PEAK_COLOR, fontWeight: 800 } : undefined}
                  >
                    {v != null ? v.toFixed(2) : '—'}
                    {isPeak && ' ★'}
                  </Table.Td>
                );
              })}
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
      </Table.ScrollContainer>
    </Stack>
  </Card>
);

export default ParetoSolutionsTable;
