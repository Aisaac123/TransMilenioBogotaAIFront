import {
  Badge,
  Button,
  Divider,
  Drawer,
  Group,
  ScrollArea,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { MapPin, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { objectiveLabel } from '../../components/charts/objectiveLabels';
import { isPeakCell, PEAK_COLOR, type ObjectivePeak } from '../../utils/pareto';
import { slotLabel } from '../../utils/format';
import type { ParetoSolution } from '../../services/types/optimization.types';

interface ParetoSolutionDrawerProps {
  selected: ParetoSolution | null;
  selectedIdx: number | null;
  objectiveNames: string[];
  peaks: ObjectivePeak[];
  executionId: string | undefined;
  onClose: () => void;
}

const formatRawValue = (value: unknown): string => {
  if (typeof value !== 'number') return '—';
  return Math.abs(value) >= 100
    ? value.toLocaleString('es-CO', { maximumFractionDigits: 1 })
    : value.toLocaleString('es-CO', { maximumFractionDigits: 3 });
};

/** Drawer lateral con el detalle completo de la solución seleccionada. */
const ParetoSolutionDrawer = ({
  selected,
  selectedIdx,
  objectiveNames,
  peaks,
  executionId,
  onClose,
}: ParetoSolutionDrawerProps) => {
  const navigate = useNavigate();

  return (
    <Drawer
      opened={selected != null}
      onClose={onClose}
      position="right"
      size="md"
      title={
        selected ? (
          <Group gap="sm">
            <Text fw={700}>Solución #{selected.rank}</Text>
            {selected.is_pareto ? (
              <Badge size="sm" color="brand" variant="filled" radius="sm">No dominada</Badge>
            ) : (
              <Badge size="sm" color="gray" variant="light" radius="sm">Dominada</Badge>
            )}
            {selected.feasible === false && (
              <Badge size="sm" color="red" variant="light" radius="sm">Infactible</Badge>
            )}
          </Group>
        ) : null
      }
      padding="lg"
    >
      {selected && (
        <ScrollArea h="calc(100vh - 120px)" offsetScrollbars>
          <Stack gap="lg">
            {/* KPIs de la solución */}
            <SimpleGrid cols={3} spacing="sm">
              {[
                { label: 'Fitness', value: selected.fitness?.toFixed(4) ?? '—' },
                { label: 'Distancia', value: selected.total_distance != null ? `${selected.total_distance.toFixed(1)} km` : '—' },
                { label: 'Demanda', value: selected.total_demand?.toFixed(0) ?? '—' },
              ].map((k) => (
                <div key={k.label} className="spec-tile">
                  <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }}>
                    {k.label}
                  </Text>
                  <Text size="lg" fw={700} ff="monospace">{k.value}</Text>
                </div>
              ))}
            </SimpleGrid>

            {/* TOPSIS destacado */}
            {selected.topsis_score != null && (
              <div
                className="spec-tile"
                style={{
                  borderColor: 'var(--brand-border)',
                  background: 'var(--brand-soft)',
                }}
              >
                <Group justify="space-between" wrap="nowrap">
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }}>
                      Puntaje TOPSIS
                    </Text>
                    <Text size="xl" fw={800} ff="monospace" c="brand">
                      {selected.topsis_score.toFixed(4)}
                    </Text>
                  </div>
                  <ThemeIcon size={44} radius="xl" variant="light" color="brand">
                    <Trophy size={20} />
                  </ThemeIcon>
                </Group>
                <Text size="xs" c="dimmed" mt={4}>
                  Compromiso global entre los {objectiveNames.length} objetivos normalizados.
                </Text>
              </div>
            )}

            {/* Vector de objetivos con barras */}
            <div>
              <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb="sm" style={{ letterSpacing: '0.08em' }}>
                Vector de objetivos (normalizado)
              </Text>
              <Stack gap={10}>
                {objectiveNames.map((n) => {
                  const v = selected.objective_vector?.[n];
                  const pct = v != null ? Math.min(100, Math.max(0, v * 100)) : 0;
                  const isPeak = selectedIdx != null && isPeakCell(peaks, n, selectedIdx, v);
                  return (
                    <div key={n}>
                      <Group justify="space-between" mb={3} wrap="nowrap">
                        <Text size="xs" fw={600} style={isPeak ? { color: PEAK_COLOR } : undefined}>
                          {objectiveLabel(n)}{isPeak ? ' ★' : ''}
                        </Text>
                        <Text size="xs" ff="monospace" fw={600} c="dimmed">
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

            {/* Métricas reales (raw): unidades originales, comparables
                entre ejecuciones — el vector normalizado es relativo a
                la franja/ejecución y no sirve para comparar corridas. */}
            {selected.raw_scores && Object.keys(selected.raw_scores).length > 0 && (
              <div>
                <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb="sm" style={{ letterSpacing: '0.08em' }}>
                  Métricas reales (raw)
                </Text>
                <Stack gap={6}>
                  {Object.entries(selected.raw_scores).flatMap(([family, metrics]) =>
                    Object.entries(metrics ?? {}).map(([metric, value]) => (
                      <Group key={`${family}-${metric}`} justify="space-between" wrap="nowrap">
                        <Text size="xs" c="dimmed">
                          {objectiveLabel(metric)}
                        </Text>
                        <Text size="xs" ff="monospace" fw={600}>
                          {formatRawValue(value)}
                        </Text>
                      </Group>
                    )),
                  )}
                </Stack>
                <Text size="xs" c="dimmed" mt={6}>
                  Valores en unidades reales del criterio — comparables entre
                  ejecuciones del mismo slot y dataset.
                </Text>
              </div>
            )}

            <Divider />

            {/* Detalles de ruta */}
            <SimpleGrid cols={2} spacing="sm">
              <div className="spec-tile">
                <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }}>
                  Franja
                </Text>
                <Text size="sm" fw={600} ff="monospace">{selected.slot != null ? slotLabel(selected.slot) : '—'}</Text>
              </div>
              <div className="spec-tile">
                <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }}>
                  Ruta
                </Text>
                <Text size="sm" fw={600} ff="monospace">{selected.route_index ?? '—'}</Text>
              </div>
              <div className="spec-tile">
                <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }}>
                  <Group gap={4} wrap="nowrap"><MapPin size={11} /> Paradas</Group>
                </Text>
                <Text size="sm" fw={600}>{selected.stops?.length ?? 0}</Text>
              </div>
              <div className="spec-tile">
                <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }}>
                  Índice
                </Text>
                <Text size="sm" fw={600} ff="monospace">#{selectedIdx}</Text>
              </div>
            </SimpleGrid>

            <Button
              variant="light"
              fullWidth
              onClick={() => navigate(`/results/${executionId}`)}
            >
              Ver resultados completos de la ejecución
            </Button>
          </Stack>
        </ScrollArea>
      )}
    </Drawer>
  );
};

export default ParetoSolutionDrawer;
