import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Center,
  Divider,
  Drawer,
  Group,
  Loader,
  ScrollArea,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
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
import { ArrowLeft, GitFork, MapPin, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePareto } from '../../hooks/usePareto';
import { useChartTheme } from '../../hooks/useChartTheme';
import { useMantineTheme } from '@mantine/core';
import { objectiveLabel } from '../../components/charts/objectiveLabels';
import { computePeaks, isPeakCell, PEAK_COLOR, solutionLabel } from '../../utils/pareto';
import { slotLabel } from '../../utils/format';
import type { ParetoSolution } from '../../services/types/optimization.types';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';

const ParetoExplorer = () => {
  const { executionId } = useParams<{ executionId: string }>();
  const { data, isLoading, error } = usePareto(executionId);
  const theme = useMantineTheme();
  const chart = useChartTheme();
  const navigate = useNavigate();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const objectiveNames = useMemo(() => {
    if (!data?.solutions?.length) return [];
    const names = new Set<string>();
    for (const s of data.solutions) {
      Object.keys(s.objective_vector ?? {}).forEach((k) => names.add(k));
    }
    return [...names];
  }, [data]);

  const peaks = useMemo(
    () => (data?.solutions ? computePeaks(data.solutions, objectiveNames) : []),
    [data, objectiveNames],
  );

  const [axisX, setAxisX] = useState<string>('');
  const [axisY, setAxisY] = useState<string>('');
  const xKey = axisX || objectiveNames[0] || '';
  const yKey = axisY || objectiveNames[1] || objectiveNames[0] || '';

  const scatterData = useMemo(() => {
    if (!data?.solutions) return [];
    return data.solutions.map((s, i) => ({
      x: s.objective_vector?.[xKey] ?? 0,
      y: s.objective_vector?.[yKey] ?? 0,
      rank: s.rank,
      topsis: s.topsis_score ?? 0,
      idx: i,
      isPareto: s.is_pareto,
      // Estrella solo si el pico está en alguno de los dos ejes visibles.
      isPeak: peaks.some(
        (p) => p.solutionIndex === i && (p.objective === xKey || p.objective === yKey),
      ),
      stops: s.stops?.length ?? 0,
    }));
  }, [data, xKey, yKey, peaks]);

  const axisOptions = objectiveNames.map((n) => ({ value: n, label: objectiveLabel(n) }));

  // Recharts entrega el punto clickeado con su `payload` (nuestro scatterData).
  const handlePointClick = (point: unknown) => {
    const idx = (point as { payload?: { idx?: number } })?.payload?.idx;
    if (idx != null) setSelectedIdx(idx);
  };

  if (isLoading) {
    return (
      <Center py="xl">
        <Loader size="lg" />
      </Center>
    );
  }

  if (error) {
    return <Alert color="red" variant="light" title="Error">{error}</Alert>;
  }

  if (!data || data.count === 0) {
    return (
      <EmptyState
        icon={<GitFork size={22} />}
        title="Sin frente de Pareto"
        description="Esta ejecución no tiene soluciones multi-objetivo. Ejecuta un entrenamiento NSGA-II o NSGA-III para generar el frente."
      />
    );
  }

  const topSolution = data.solutions.find((s) => s.topsis_score != null);
  const selected = selectedIdx != null ? data.solutions[selectedIdx] ?? null : null;

  return (
    <Stack gap="xl">
      <PageHeader
        title="Explorador de Pareto"
        description={`Ejecución ${executionId} — ${data.pareto_count} soluciones en el frente, ${data.count} rankeadas por TOPSIS`}
      />

      <Group gap="sm">
        <Badge size="lg" variant="light" color="brand">
          {data.pareto_count} en el frente
        </Badge>
        <Badge size="lg" variant="light" color="teal">
          {data.count} soluciones evaluadas
        </Badge>
        {topSolution?.topsis_score != null && (
          <Badge size="lg" variant="light" color="yellow" leftSection={<Trophy size={12} />}>
            Mejor TOPSIS: #{topSolution.rank} ({topSolution.topsis_score.toFixed(3)})
          </Badge>
        )}
      </Group>

      {peaks.length > 0 && (
        <Group gap="xs" wrap="wrap">
          <Text size="xs" fw={700} c="dimmed" tt="uppercase" style={{ letterSpacing: '0.08em' }}>
            Picos del frente:
          </Text>
          {peaks.map((p) => {
            const sol = data.solutions[p.solutionIndex];
            return (
              <Badge
                key={p.objective}
                size="sm"
                variant="light"
                color="yellow"
                radius="sm"
                style={{ cursor: sol ? 'pointer' : 'default' }}
                onClick={() => sol && setSelectedIdx(p.solutionIndex)}
              >
                {objectiveLabel(p.objective)} {p.value.toFixed(2)} · {sol ? solutionLabel(sol, p.solutionIndex) : ''}
              </Badge>
            );
          })}
        </Group>
      )}

      {/* Scatter: 2 objetivos seleccionables, color por score TOPSIS */}
      <Card withBorder padding="lg" radius="lg">
        <Stack gap="md">
          <Group gap="md">
            <Select
              label="Eje X"
              data={axisOptions}
              value={xKey}
              onChange={(v) => v && setAxisX(v)}
              w={260}
              allowDeselect={false}
            />
            <Select
              label="Eje Y"
              data={axisOptions}
              value={yKey}
              onChange={(v) => v && setAxisY(v)}
              w={260}
              allowDeselect={false}
            />
            <Text size="xs" c="dimmed" mt="auto">
              Posiciones normalizadas [0,1] — mayor es mejor. Haz click en un punto o fila para inspeccionar la solución.
            </Text>
          </Group>
          <div style={{ cursor: 'pointer' }}>
          <ResponsiveContainer width="100%" height={400}>
            <ScatterChart margin={{ top: 12, right: 24, bottom: 8, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
              <XAxis
                type="number" dataKey="x" name={objectiveLabel(xKey)}
                domain={[0, 1]} tickFormatter={(v) => v.toFixed(2)}
                stroke={chart.axisColor} tickLine={false} axisLine={false}
                tick={{ fontSize: 11, fill: chart.axisColor }} tickMargin={8}
              />
              <YAxis
                type="number" dataKey="y" name={objectiveLabel(yKey)}
                domain={[0, 1]} tickFormatter={(v) => v.toFixed(2)}
                stroke={chart.axisColor} tickLine={false} axisLine={false}
                tick={{ fontSize: 11, fill: chart.axisColor }} tickMargin={8}
                width={56}
                label={{
                  value: objectiveLabel(yKey), angle: -90, position: 'insideLeft',
                  fill: chart.axisColor, fontSize: 11, offset: 18,
                }}
              />
              <ZAxis range={[40, 40]} />
              <Tooltip
                cursor={{ stroke: chart.axisColor, strokeDasharray: '3 3', strokeOpacity: 0.4 }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload as (typeof scatterData)[number];
                  return (
                    <div
                      style={{
                        backgroundColor: chart.tooltipBg,
                        border: `1px solid ${chart.tooltipBorder}`,
                        borderRadius: theme.radius.md,
                        padding: '10px 12px',
                        fontSize: 12,
                        boxShadow: chart.tooltipShadow,
                        color: 'var(--mantine-color-text)',
                        minWidth: 170,
                      }}
                    >
                      <div style={{ fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            width: 8, height: 8, borderRadius: '50%',
                            background: d.isPareto ? chart.brand : chart.dimmed,
                            display: 'inline-block',
                          }}
                        />
                        {d.isPareto ? 'No dominada' : 'Dominada'} · rank #{d.rank}
                        {d.isPeak && <span style={{ color: PEAK_COLOR }}> · ★ pico</span>}
                      </div>
                      <div style={{ color: 'var(--mantine-color-dimmed)', display: 'grid', gap: 3 }}>
                        <span>{objectiveLabel(xKey)}: <b style={{ color: 'var(--mantine-color-text)' }}>{d.x.toFixed(3)}</b></span>
                        <span>{objectiveLabel(yKey)}: <b style={{ color: 'var(--mantine-color-text)' }}>{d.y.toFixed(3)}</b></span>
                        <span>TOPSIS: <b style={{ color: 'var(--mantine-color-text)' }}>{d.topsis.toFixed(3)}</b></span>
                        <span>Paradas: <b style={{ color: 'var(--mantine-color-text)' }}>{d.stops}</b></span>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend
                wrapperStyle={{ fontSize: 12, color: chart.legendColor, paddingTop: 10 }}
                iconType="circle"
                iconSize={8}
              />
              <Scatter
                name="No dominadas"
                data={scatterData.filter((d) => d.isPareto && !d.isPeak)}
                fill={chart.brand}
                fillOpacity={0.9}
                stroke={chart.isDark ? '#0b0907' : '#ffffff'}
                strokeWidth={1.5}
                onClick={handlePointClick}
              />
              <Scatter
                name="Dominadas"
                data={scatterData.filter((d) => !d.isPareto && !d.isPeak)}
                fill={chart.dimmed}
                fillOpacity={0.55}
                stroke={chart.isDark ? '#0b0907' : '#ffffff'}
                strokeWidth={1}
                onClick={handlePointClick}
              />
              <Scatter
                name="Picos del frente"
                data={scatterData.filter((d) => d.isPeak)}
                fill={PEAK_COLOR}
                fillOpacity={1}
                shape="star"
                stroke={chart.isDark ? '#0b0907' : '#ffffff'}
                strokeWidth={1}
                onClick={handlePointClick}
              />
            </ScatterChart>
          </ResponsiveContainer>
          </div>
        </Stack>
      </Card>

      {/* Comparativa de soluciones */}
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
              {data.solutions.map((s: ParetoSolution, rowIdx: number) => (
                <Table.Tr
                  key={`${s.slot}-${s.route_index}-${s.rank}`}
                  onClick={() => setSelectedIdx(rowIdx)}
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

      {/* Inspector de solución */}
      <Drawer
        opened={selected != null}
        onClose={() => setSelectedIdx(null)}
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
                            {typeof value === 'number'
                              ? Math.abs(value) >= 100
                                ? value.toLocaleString('es-CO', { maximumFractionDigits: 1 })
                                : value.toLocaleString('es-CO', { maximumFractionDigits: 3 })
                              : '—'}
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

      <Group>
        <Link to={`/results/${executionId}`} style={{ textDecoration: 'none' }}>
          <Badge
            variant="light"
            color="gray"
            leftSection={<ArrowLeft size={12} />}
            style={{ cursor: 'pointer' }}
          >
            Volver a resultados
          </Badge>
        </Link>
      </Group>
    </Stack>
  );
};

export default ParetoExplorer;
