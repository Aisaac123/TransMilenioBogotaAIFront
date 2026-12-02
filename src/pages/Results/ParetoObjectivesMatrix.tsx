import {
  Badge,
  Card,
  Group,
  ScrollArea,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { Crown, Trophy } from 'lucide-react';
import { useChartTheme } from '../../hooks/useChartTheme';
import { objectiveLabel } from '../../components/charts/objectiveLabels';
import SectionHeader from '../../components/ui/SectionHeader';
import {
  isPeakCell as isObjectivePeak,
  PEAK_COLOR,
  solutionLabel,
  type ObjectivePeak,
} from '../../utils/pareto';
import type { ParetoSolution } from '../../services/types/optimization.types';

/** Máximo de filas en la matriz de objetivos para no saturar el DOM. */
export const MATRIX_ROW_LIMIT = 40;

const hexToRgba = (hex: string, alpha: number): string => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export interface MatrixRow {
  s: ParetoSolution;
  idx: number;
}

interface ParetoObjectivesMatrixProps {
  matrixRows: MatrixRow[];
  objectiveNames: string[];
  peaks: ObjectivePeak[];
  selectedIdx: number | null;
  selected: ParetoSolution | null;
  totalSolutions: number;
  paretoCount: number;
  onSelect: (idx: number | null) => void;
}

/** Matriz de objetivos por solución + panel de perfil de la seleccionada. */
const ParetoObjectivesMatrix = ({
  matrixRows,
  objectiveNames,
  peaks,
  selectedIdx,
  selected,
  totalSolutions,
  paretoCount,
  onSelect,
}: ParetoObjectivesMatrixProps) => {
  const chart = useChartTheme();

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <SectionHeader
          title="Objetivos por solución"
          description={`Frente primero (${paretoCount}), luego por puntaje TOPSIS. Haz click en una fila para ver su perfil.`}
          icon={<Trophy size={18} />}
        />
        <SimpleGrid cols={{ base: 1, lg: selected ? 5 : 1 }} spacing="lg">
          <div style={{ gridColumn: selected ? 'span 3' : 'span 1' }}>
            <ScrollArea h={420} type="auto">
              <Table striped highlightOnHover fz="xs" withTableBorder withColumnBorders>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Solución</Table.Th>
                    <Table.Th>No dominada</Table.Th>
                    <Table.Th>TOPSIS</Table.Th>
                    {objectiveNames.map((n) => (
                      <Table.Th key={n} ta="center">{objectiveLabel(n)}</Table.Th>
                    ))}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {matrixRows.map(({ s, idx }) => {
                    const isSel = selectedIdx === idx;
                    return (
                      <Table.Tr
                        key={`${s.slot}-${s.route_index}-${s.rank}-${idx}`}
                        onClick={() => onSelect(isSel ? null : idx)}
                        style={{
                          cursor: 'pointer',
                          background: isSel ? 'var(--brand-soft)' : undefined,
                        }}
                      >
                        <Table.Td>
                          <Text size="xs" fw={600} ff="monospace">
                            {solutionLabel(s, idx)}
                          </Text>
                          {s.fitness != null && (
                            <Text size="xs" c="dimmed" ff="monospace">
                              fit {s.fitness.toFixed(3)}
                            </Text>
                          )}
                        </Table.Td>
                        <Table.Td>
                          {s.is_pareto ? (
                            <Badge size="xs" color="brand" variant="filled" radius="sm">Sí</Badge>
                          ) : (
                            <Text size="xs" c="dimmed">—</Text>
                          )}
                        </Table.Td>
                        <Table.Td>
                          {s.topsis_score != null ? s.topsis_score.toFixed(3) : '—'}
                        </Table.Td>
                        {objectiveNames.map((n) => {
                          const v = s.objective_vector?.[n];
                          const isPeakCell = isObjectivePeak(peaks, n, idx, v);
                          return (
                            <Table.Td
                              key={n}
                              ta="center"
                              style={{
                                background: v != null
                                  ? hexToRgba(chart.brand, 0.12 + 0.55 * Math.min(1, Math.max(0, v)))
                                  : undefined,
                                fontWeight: isPeakCell ? 800 : 500,
                                color: isPeakCell ? PEAK_COLOR : undefined,
                              }}
                            >
                              {v != null ? v.toFixed(2) : '—'}
                            </Table.Td>
                          );
                        })}
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </ScrollArea>
            {totalSolutions > MATRIX_ROW_LIMIT && (
              <Text size="xs" c="dimmed" mt={6}>
                Mostrando las {MATRIX_ROW_LIMIT} mejores de {totalSolutions} soluciones.
                El frente completo está en el explorador.
              </Text>
            )}
          </div>

          {selected && (
            <div style={{ gridColumn: 'span 2', minWidth: 0 }}>
              <Group justify="space-between" mb="sm" wrap="wrap">
                <Text size="sm" fw={700}>
                  Perfil — {solutionLabel(selected, selectedIdx ?? 0)}
                </Text>
                <Badge
                  size="sm"
                  variant="light"
                  color={selected.is_pareto ? 'brand' : 'gray'}
                  radius="sm"
                >
                  {selected.is_pareto ? 'No dominada' : 'Dominada'}
                </Badge>
              </Group>
              <Stack gap={8}>
                {objectiveNames.map((n) => {
                  const v = selected.objective_vector?.[n];
                  const pct = v != null ? Math.min(100, Math.max(0, v * 100)) : 0;
                  const isPeak = selectedIdx != null && isObjectivePeak(peaks, n, selectedIdx, v);
                  return (
                    <div key={n}>
                      <Group justify="space-between" mb={2} wrap="nowrap">
                        <Group gap={4} wrap="nowrap">
                          <Text size="xs" fw={600}>{objectiveLabel(n)}</Text>
                          {isPeak && (
                            <Crown size={11} color={PEAK_COLOR} aria-label="Pico del frente" />
                          )}
                        </Group>
                        <Text size="xs" ff="monospace" fw={600} c={isPeak ? undefined : 'dimmed'} style={isPeak ? { color: PEAK_COLOR } : undefined}>
                          {v != null ? v.toFixed(3) : '—'}
                        </Text>
                      </Group>
                      <div className="fitness-meter" style={{ width: '100%' }}>
                        <span
                          style={{
                            width: `${pct}%`,
                            background: isPeak ? PEAK_COLOR : v != null && v >= 0.66 ? 'var(--brand)' : 'var(--mantine-color-dimmed)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </Stack>
            </div>
          )}
        </SimpleGrid>
      </Stack>
    </Card>
  );
};

export default ParetoObjectivesMatrix;
