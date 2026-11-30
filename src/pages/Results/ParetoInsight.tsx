import { useMemo, useState } from 'react';
import {
  Badge,
  Card,
  Center,
  Group,
  Loader,
  Progress,
  ScrollArea,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { useMantineTheme } from '@mantine/core';
import {
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { Crosshair, Crown, GitFork, Sparkles, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePareto } from '../../hooks/usePareto';
import ParetoEvolutionChart from './ParetoEvolutionChart';
import { useChartTheme } from '../../hooks/useChartTheme';
import ObjectiveRadarChart from '../../components/charts/ObjectiveRadarChart';
import { OBJECTIVE_LABELS, objectiveLabel } from '../../components/charts/objectiveLabels';
import SectionHeader from '../../components/ui/SectionHeader';
import {
  computePeaks,
  isPeakCell as isObjectivePeak,
  PEAK_COLOR,
  solutionLabel,
} from '../../utils/pareto';

interface ParetoInsightProps {
  executionId: string;
  /** Brecha del frente (NN máx/media) desde KPIs; null si no aplica. */
  improvementPotential?: number | null;
}

/** Máximo de filas en la matriz de objetivos para no saturar el DOM. */
const MATRIX_ROW_LIMIT = 40;

/** Potencial de mejora → lectura intuitiva para el admin. */
const potentialMeta = (v?: number | null) => {
  if (v == null) return null;
  if (v < 1.4) {
    return { label: 'Frente compacto', hint: 'Pocas probabilidades de encontrar una solución intermedia mejor.', color: 'green', pct: 25 };
  }
  if (v < 2.0) {
    return { label: 'Brechas moderadas', hint: 'Hay regiones del espacio de objetivos poco exploradas.', color: 'yellow', pct: 60 };
  }
  return { label: 'Amplio espacio por explorar', hint: 'Es probable que existan soluciones intermedias mejores no encontradas.', color: 'red', pct: 90 };
};

const hexToRgba = (hex: string, alpha: number): string => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/**
 * Resumen visual del frente de Pareto para ejecuciones NSGA-II/III:
 * radar TOPSIS + scatter con picos, matriz de objetivos por solución y
 * perfil en barras de la solución seleccionada.
 */
const ParetoInsight = ({ executionId, improvementPotential }: ParetoInsightProps) => {
  const { data, isLoading, error } = usePareto(executionId);
  const theme = useMantineTheme();
  const chart = useChartTheme();
  const [axisX, setAxisX] = useState('');
  const [axisY, setAxisY] = useState('');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const objectiveNames = useMemo(() => {
    if (!data?.solutions?.length) return [];
    const names = new Set<string>();
    for (const s of data.solutions) {
      Object.keys(s.objective_vector ?? {}).forEach((k) => names.add(k));
    }
    return [...names].sort();
  }, [data]);

  const xKey = axisX || objectiveNames[0] || '';
  const yKey = axisY || objectiveNames[1] || objectiveNames[0] || '';

  const peaks = useMemo(
    () => (data?.solutions ? computePeaks(data.solutions, objectiveNames) : []),
    [data, objectiveNames],
  );
  const scatterData = useMemo(() => {
    if (!data?.solutions) return [];
    return data.solutions.map((s, idx) => ({
      x: s.objective_vector?.[xKey] ?? 0,
      y: s.objective_vector?.[yKey] ?? 0,
      rank: s.rank,
      topsis: s.topsis_score ?? 0,
      idx,
      isPareto: s.is_pareto,
      // Estrella solo si la solución tiene el pico en alguno de los dos ejes visibles.
      isPeak: peaks.some(
        (p) =>
          p.solutionIndex === idx &&
          (p.objective === xKey || p.objective === yKey),
      ),
    }));
  }, [data, xKey, yKey, peaks]);

  const axisOptions = objectiveNames.map((n) => ({ value: n, label: objectiveLabel(n) }));
  const potential = potentialMeta(improvementPotential);

  // Matriz: frente primero, luego por TOPSIS descendente.
  const matrixRows = useMemo(() => {
    if (!data?.solutions) return [];
    return data.solutions
      .map((s, idx) => ({ s, idx }))
      .sort((a, b) => {
        if (a.s.is_pareto !== b.s.is_pareto) return a.s.is_pareto ? -1 : 1;
        return (b.s.topsis_score ?? -1) - (a.s.topsis_score ?? -1);
      })
      .slice(0, MATRIX_ROW_LIMIT);
  }, [data]);

  const selected = selectedIdx != null ? data?.solutions[selectedIdx] ?? null : null;

  if (isLoading) {
    return (
      <Card withBorder padding="lg" radius="lg" className="section-card">
        <Center py="md"><Loader size="sm" /></Center>
      </Card>
    );
  }

  if (error || !data || data.count === 0) return null;

  const best = data.solutions
    .filter((s) => s.topsis_score != null && s.objective_vector)
    .sort((a, b) => (b.topsis_score ?? 0) - (a.topsis_score ?? 0))[0];

  return (
    <Stack gap="lg">
      {/* --- Tarjeta 1: frente, picos y potencial --- */}
      <Card withBorder padding="lg" radius="lg" className="section-card">
        <Stack gap="lg">
          <Group justify="space-between" wrap="wrap">
            <SectionHeader
              title="Frente de Pareto"
              description={best?.objective_vector
                ? `Mejor compromiso TOPSIS: solución #${best.rank} de ${data.count} evaluadas`
                : `${data.pareto_count} soluciones en el frente de ${data.count} evaluadas`}
              icon={<GitFork size={18} />}
            />
            <Group gap="xs">
              <Badge size="lg" variant="light" color="brand">
                {data.pareto_count} en el frente
              </Badge>
              {best?.topsis_score != null && (
                <Badge size="lg" variant="light" color="yellow" leftSection={<Trophy size={12} />}>
                  TOPSIS {best.topsis_score.toFixed(3)}
                </Badge>
              )}
              <Link to={`/pareto/${executionId}`} style={{ textDecoration: 'none' }}>
                <Badge
                  size="lg"
                  variant="filled"
                  color="brand"
                  leftSection={<Crosshair size={12} />}
                  style={{ cursor: 'pointer' }}
                >
                  Explorar
                </Badge>
              </Link>
            </Group>
          </Group>

          {best?.objective_vector && (
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
              <div>
                <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb="sm" style={{ letterSpacing: '0.08em' }}>
                  Perfil de objetivos — solución #{best.rank}
                </Text>
                <ObjectiveRadarChart vector={best.objective_vector} labels={OBJECTIVE_LABELS} />
              </div>
              <Stack gap="xs" justify="center">
                <Text size="sm" c="dimmed">
                  Esta solución domina el equilibrio global según TOPSIS. Cada eje del radar es un
                  objetivo normalizado [0,1] — mientras más alejado del centro, mejor puntúa en ese criterio.
                </Text>
                <Group gap="xs" wrap="wrap">
                  {Object.entries(best.objective_vector)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 3)
                    .map(([name, v]) => (
                      <Badge key={name} size="sm" variant="light" color="brand" radius="sm">
                        {OBJECTIVE_LABELS[name] ?? name}: {(v * 100).toFixed(0)}%
                      </Badge>
                    ))}
                </Group>
              </Stack>
            </SimpleGrid>
          )}

          {/* Scatter con picos destacados */}
          <div>
            <Group justify="space-between" mb="sm" wrap="wrap">
              <Text size="xs" fw={700} c="dimmed" tt="uppercase" style={{ letterSpacing: '0.08em' }}>
                Dispersión del frente — todas las soluciones
              </Text>
              <Group gap="sm">
                <Select
                  size="xs"
                  data={axisOptions}
                  value={xKey}
                  onChange={(v) => v && setAxisX(v)}
                  w={190}
                  allowDeselect={false}
                />
                <Select
                  size="xs"
                  data={axisOptions}
                  value={yKey}
                  onChange={(v) => v && setAxisY(v)}
                  w={190}
                  allowDeselect={false}
                />
              </Group>
            </Group>
            <ResponsiveContainer width="100%" height={280}>
              <ScatterChart margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
                <XAxis
                  type="number" dataKey="x" name={objectiveLabel(xKey)}
                  domain={[0, 1]} tickFormatter={(v) => v.toFixed(2)}
                  stroke={chart.axisColor} tickLine={false} axisLine={false}
                  tick={{ fontSize: 10, fill: chart.axisColor }} tickMargin={6}
                />
                <YAxis
                  type="number" dataKey="y" name={objectiveLabel(yKey)}
                  domain={[0, 1]} tickFormatter={(v) => v.toFixed(2)}
                  stroke={chart.axisColor} tickLine={false} axisLine={false}
                  tick={{ fontSize: 10, fill: chart.axisColor }} tickMargin={6}
                  width={44}
                />
                <ZAxis range={[36, 36]} />
                <Tooltip
                  cursor={{ stroke: chart.axisColor, strokeDasharray: '3 3', strokeOpacity: 0.4 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload as (typeof scatterData)[number];
                    const sol = data.solutions[d.idx];
                    return (
                      <div
                        style={{
                          backgroundColor: chart.tooltipBg,
                          border: `1px solid ${chart.tooltipBorder}`,
                          borderRadius: theme.radius.md,
                          padding: '8px 10px',
                          fontSize: 12,
                          boxShadow: chart.tooltipShadow,
                          color: 'var(--mantine-color-text)',
                          minWidth: 160,
                        }}
                      >
                        <div style={{ fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span
                            style={{
                              width: 8, height: 8, borderRadius: '50%',
                              background: d.isPareto ? chart.brand : chart.dimmed,
                              display: 'inline-block',
                            }}
                          />
                          {d.isPareto ? 'No dominada' : 'Dominada'} · rank #{d.rank}
                          {sol && <span style={{ color: 'var(--mantine-color-dimmed)', fontWeight: 500 }}>· {solutionLabel(sol, d.idx)}</span>}
                        </div>
                        <div style={{ color: 'var(--mantine-color-dimmed)' }}>
                          {objectiveLabel(xKey)}: <b>{d.x.toFixed(3)}</b> · {objectiveLabel(yKey)}: <b>{d.y.toFixed(3)}</b>
                          {d.topsis > 0 && <> · TOPSIS <b>{d.topsis.toFixed(3)}</b></>}
                        </div>
                      </div>
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11, color: chart.legendColor, paddingTop: 6 }} iconType="circle" iconSize={8} />
                <Scatter name="Dominadas" data={scatterData.filter((d) => !d.isPareto)} fill={chart.dimmed} fillOpacity={0.45} stroke={chart.isDark ? '#0b0907' : '#ffffff'} strokeWidth={1} />
                <Scatter name="No dominadas" data={scatterData.filter((d) => d.isPareto && !d.isPeak)} fill={chart.brand} fillOpacity={0.9} stroke={chart.isDark ? '#0b0907' : '#ffffff'} strokeWidth={1.5} />
                <Scatter
                  name="Picos del frente"
                  data={scatterData.filter((d) => d.isPeak)}
                  fill={PEAK_COLOR}
                  fillOpacity={1}
                  shape="star"
                  stroke={chart.isDark ? '#0b0907' : '#ffffff'}
                  strokeWidth={1}
                />
              </ScatterChart>
            </ResponsiveContainer>
            <Text size="xs" c="dimmed" mt={4}>
              Cada punto es una solución evaluada; esmeralda = no dominada en ningún criterio,
              gris = dominada, estrella dorada = solución que alcanza el mejor valor en alguno de los ejes.
            </Text>
          </div>

          {/* Picos por objetivo: mejor valor de cada criterio del frente */}
          {peaks.length > 0 && (
            <div>
              <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb="xs" style={{ letterSpacing: '0.08em' }}>
                Picos del frente — mejor valor por criterio
              </Text>
              <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} spacing="sm">
                {peaks.map((p) => {
                  const sol = data.solutions[p.solutionIndex];
                  return (
                    <div
                      key={p.objective}
                      className="spec-tile"
                      style={{
                        cursor: sol ? 'pointer' : 'default',
                        borderColor: 'color-mix(in srgb, var(--mantine-color-yellow-6) 45%, transparent)',
                      }}
                      onClick={() => sol && setSelectedIdx(p.solutionIndex)}
                    >
                      <Group gap={6} wrap="nowrap" mb={4}>
                        <Crown size={14} color={PEAK_COLOR} />
                        <Text size="xs" fw={700} c="dimmed" tt="uppercase" style={{ letterSpacing: '0.04em' }}>
                          {objectiveLabel(p.objective)}
                        </Text>
                      </Group>
                      <Text size="xl" fw={800} ff="monospace" style={{ color: PEAK_COLOR, lineHeight: 1.1 }}>
                        {p.value.toFixed(2)}
                      </Text>
                      <div className="fitness-meter" style={{ marginTop: 6 }}>
                        <span style={{ width: `${Math.min(100, Math.max(0, p.value * 100))}%`, background: PEAK_COLOR }} />
                      </div>
                      <Text size="xs" c="dimmed" mt={2} truncate>
                        {sol ? solutionLabel(sol, p.solutionIndex) : `#${p.solutionIndex}`}
                      </Text>
                    </div>
                  );
                })}
              </SimpleGrid>
            </div>
          )}

          {/* Potencial de mejora: gauge intuitivo */}
          {potential && (
            <div
              className="spec-tile"
              style={{
                borderColor: 'var(--brand-border)',
                background: 'var(--brand-soft)',
              }}
            >
              <Group justify="space-between" wrap="wrap" mb={6}>
                <Group gap="xs">
                  <Sparkles size={16} color="var(--brand)" />
                  <Text size="sm" fw={700}>¿Qué tan probable es encontrar una solución mejor?</Text>
                </Group>
                <Badge size="lg" variant="light" color={potential.color} radius="sm">
                  {potential.label}
                </Badge>
              </Group>
              <Progress
                value={potential.pct}
                size="lg"
                radius="xl"
                color={potential.color}
              />
              <Text size="xs" c="dimmed" mt={6}>
                {potential.hint} Basado en la brecha del frente (distancia entre soluciones vecinas:
                {' '}{improvementPotential?.toFixed(2)}× la media).
              </Text>
            </div>
          )}
        </Stack>
      </Card>

      {/* --- Tarjeta 1b: evolución del frente por generación --- */}
      <ParetoEvolutionChart executionId={executionId} />

      {/* --- Tarjeta 2: matriz de objetivos + perfil de la solución --- */}
      <Card withBorder padding="lg" radius="lg" className="section-card">
        <Stack gap="lg">
          <SectionHeader
            title="Objetivos por solución"
            description={`Frente primero (${data.pareto_count}), luego por puntaje TOPSIS. Haz click en una fila para ver su perfil.`}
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
                          onClick={() => setSelectedIdx(isSel ? null : idx)}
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
              {data.solutions.length > MATRIX_ROW_LIMIT && (
                <Text size="xs" c="dimmed" mt={6}>
                  Mostrando las {MATRIX_ROW_LIMIT} mejores de {data.solutions.length} soluciones.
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
    </Stack>
  );
};

export default ParetoInsight;
