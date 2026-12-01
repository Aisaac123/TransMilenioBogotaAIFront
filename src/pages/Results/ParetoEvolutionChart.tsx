import { useMemo, useState } from 'react';
import { Badge, Button, Card, Center, Group, Loader, Select, Stack, Table, Text } from '@mantine/core';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GitCommitHorizontal, MousePointerClick } from 'lucide-react';
import { useParetoHistory } from '../../hooks/useParetoHistory';
import { useChartTheme } from '../../hooks/useChartTheme';
import { objectiveLabel } from '../../components/charts/objectiveLabels';
import SectionHeader from '../../components/ui/SectionHeader';
import { PEAK_COLOR } from '../../utils/pareto';

interface ParetoEvolutionChartProps {
  executionId: string;
}

interface GenPoint {
  gen: number;
  front: number;
  dominated: number;
  frontFitness: number | null;
  dominatedFitness: number | null;
}

const mean = (vals: number[]): number | null =>
  vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;

/** "slot0_route7" → { slot: 0, route: 7 }; null si no calza. */
const parseWorker = (worker: string): { slot: number; route: number | null } | null => {
  const m = worker.match(/^slot(\d+)(?:_route(\d+))?$/);
  if (!m) return null;
  return { slot: Number(m[1]), route: m[2] != null ? Number(m[2]) : null };
};

/** Etiqueta completa: "Franja 0 · R7" (mapa: solo "Franja 0"). */
const workerLabel = (worker: string, showRoute: boolean): string => {
  const parsed = parseWorker(worker);
  if (!parsed) return worker;
  const base = `Franja ${parsed.slot}`;
  return showRoute && parsed.route != null ? `${base} · R${parsed.route}` : base;
};

/**
 * Evolución del frente de Pareto generación a generación: barras con el
 * conteo de soluciones no dominadas vs dominadas representativas (top-25
 * por ruta) y línea con el fitness medio del frente. Click en una
 * generación muestra su detalle.
 */
const ParetoEvolutionChart = ({ executionId }: ParetoEvolutionChartProps) => {
  const { data, isLoading, error } = useParetoHistory(executionId);
  const chart = useChartTheme();
  const [worker, setWorker] = useState<string>('');
  const [selectedGen, setSelectedGen] = useState<number | null>(null);

  const workers = useMemo(() => {
    if (!data?.generations?.length) return [];
    return [...new Set(data.generations.map((g) => g.worker).filter((w): w is string => !!w))].sort();
  }, [data]);

  // En modo mapa todos los workers son route0: la ruta no distingue nada.
  const showRouteInLabel = useMemo(
    () => workers.some((w) => parseWorker(w)?.route !== 0 && parseWorker(w)?.route != null),
    [workers],
  );

  const generations = useMemo(() => {
    if (!data?.generations?.length) return [];
    const filtered = worker ? data.generations.filter((g) => g.worker === worker) : data.generations;
    // Modo slots sin filtro: consolidar por generación promediando workers.
    const byGen = new Map<number, typeof filtered>();
    for (const g of filtered) {
      const list = byGen.get(g.gen) ?? [];
      list.push(g);
      byGen.set(g.gen, list);
    }
    return [...byGen.entries()]
      .sort(([a], [b]) => a - b)
      .map(([gen, gens]) => {
        const entries = gens.flatMap((g) => g.entries);
        const front = entries.filter((e) => e.p);
        const dominated = entries.filter((e) => !e.p);
        return {
          gen,
          front: front.length,
          dominated: dominated.length,
          frontFitness: mean(front.map((e) => e.f).filter((f): f is number => f != null)),
          dominatedFitness: mean(dominated.map((e) => e.f).filter((f): f is number => f != null)),
          entries,
        } satisfies GenPoint & { entries: typeof entries };
      });
  }, [data, worker]);

  const points = useMemo(
    () => generations.map(({ entries: _e, ...rest }) => rest),
    [generations],
  );

  const detail = selectedGen != null
    ? generations.find((g) => g.gen === selectedGen) ?? null
    : null;

  const objectiveNames = useMemo(() => {
    const names = new Set<string>();
    for (const g of data?.generations ?? []) {
      for (const e of g.entries) {
        Object.keys(e.ov ?? {}).forEach((k) => names.add(k));
      }
    }
    return [...names].sort();
  }, [data]);

  if (isLoading) {
    return (
      <Card withBorder padding="lg" radius="lg" className="section-card">
        <Center py="md"><Loader size="sm" /></Center>
      </Card>
    );
  }

  // Sin historial (ejecuciones antiguas o modo no MO): no mostrar nada.
  if (error || !data || generations.length === 0) return null;

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <Group justify="space-between" wrap="wrap">
          <SectionHeader
            title="Evolución del frente por generación"
            description="Elige una ruta o mapa para ver cómo evoluciona generación a generación: composición de la población (barras) y fitness medio del frente vs dominadas (líneas). Click en una generación para el detalle."
            icon={<GitCommitHorizontal size={18} />}
          />
          {workers.length > 1 &&
            (workers.length <= 16 ? (
              <Group gap={6} wrap="wrap" justify="flex-end">
                <Button
                  size="compact-xs"
                  variant={!worker ? 'filled' : 'light'}
                  color={!worker ? 'brand' : 'gray'}
                  radius="sm"
                  onClick={() => { setWorker(''); setSelectedGen(null); }}
                >
                  Todas
                </Button>
                {workers.map((w) => {
                  const parsed = parseWorker(w);
                  const active = worker === w;
                  const chip = parsed
                    ? (showRouteInLabel && parsed.route != null ? `F${parsed.slot}·R${parsed.route}` : `F${parsed.slot}`)
                    : w;
                  return (
                    <Button
                      key={w}
                      size="compact-xs"
                      variant={active ? 'filled' : 'light'}
                      color={active ? 'brand' : 'gray'}
                      radius="sm"
                      title={workerLabel(w, showRouteInLabel)}
                      onClick={() => { setWorker(active ? '' : w); setSelectedGen(null); }}
                    >
                      {chip}
                    </Button>
                  );
                })}
              </Group>
            ) : (
              <Select
                size="xs"
                data={[
                  { value: '', label: 'Todas las rutas' },
                  ...workers.map((w) => ({ value: w, label: workerLabel(w, showRouteInLabel) })),
                ]}
                value={worker}
                onChange={(v) => { setWorker(v ?? ''); setSelectedGen(null); }}
                w={220}
                allowDeselect={false}
              />
            ))}
        </Group>

        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart
            data={points}
            margin={{ top: 8, right: 8, bottom: 4, left: 0 }}
            onClick={(state) => {
              const gen = (state?.activeLabel as number | undefined) ?? null;
              setSelectedGen((prev) => (prev === gen ? null : gen));
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
            <XAxis
              dataKey="gen" type="number" domain={['dataMin', 'dataMax']}
              allowDecimals={false} tick={{ fontSize: 10, fill: chart.axisColor }}
              tickLine={false} axisLine={false} tickMargin={6}
            />
            <YAxis
              yAxisId="count" allowDecimals={false}
              tick={{ fontSize: 10, fill: chart.axisColor }}
              tickLine={false} axisLine={false} width={32}
            />
            <YAxis
              yAxisId="fitness" orientation="right"
              tick={{ fontSize: 10, fill: chart.axisColor }}
              tickLine={false} axisLine={false} width={44}
              domain={['auto', 'auto']}
              tickFormatter={(v: number) => v.toFixed(2)}
            />
            <Tooltip
              cursor={{ fill: chart.cursorFill }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload as GenPoint;
                return (
                  <div
                    style={{
                      backgroundColor: chart.tooltipBg,
                      border: `1px solid ${chart.tooltipBorder}`,
                      borderRadius: 8,
                      padding: '8px 10px',
                      fontSize: 12,
                      boxShadow: chart.tooltipShadow,
                      color: 'var(--mantine-color-text)',
                    }}
                  >
                    <div style={{ fontWeight: 700, marginBottom: 4 }}>Generación {label}</div>
                    <div>
                      <span style={{ color: chart.brand }}>■</span> No dominadas: <b>{p.front}</b>
                      {' · '}
                      <span style={{ color: chart.dimmed }}>■</span> Dominadas (top-25): <b>{p.dominated}</b>
                    </div>
                    {p.frontFitness != null && (
                      <div style={{ color: 'var(--mantine-color-dimmed)' }}>
                        Fitness medio frente: <b style={{ color: PEAK_COLOR }}>{p.frontFitness.toFixed(3)}</b>
                        {p.dominatedFitness != null && (
                          <> · dominadas: <b>{p.dominatedFitness.toFixed(3)}</b></>
                        )}
                      </div>
                    )}
                  </div>
                );
              }}
            />
            <Legend wrapperStyle={{ fontSize: 11, color: chart.legendColor, paddingTop: 6 }} iconType="circle" iconSize={8} />
            {/* Barras apiladas: dominadas abajo (gris), no dominadas arriba (esmeralda) */}
            <Bar yAxisId="count" dataKey="dominated" name="Dominadas (top-25)" stackId="pop" fill={chart.dimmed} fillOpacity={0.35} radius={[0, 0, 0, 0]} />
            <Bar yAxisId="count" dataKey="front" name="No dominadas" stackId="pop" fill={chart.brand} fillOpacity={0.9} radius={[3, 3, 0, 0]} />
            {/* Evolución del fitness medio: frente (oro) vs dominadas (gris) */}
            <Line
              yAxisId="fitness" dataKey="frontFitness" name="Fitness medio — no dominadas"
              stroke={PEAK_COLOR} strokeWidth={2.5} dot={{ r: 2.5, fill: PEAK_COLOR, strokeWidth: 0 }} connectNulls
            />
            <Line
              yAxisId="fitness" dataKey="dominatedFitness" name="Fitness medio — dominadas"
              stroke={chart.dimmed} strokeWidth={1.5} strokeDasharray="4 3" dot={false} connectNulls
            />
          </ComposedChart>
        </ResponsiveContainer>

        {generations.length > 1 && (
          <Text size="xs" c="dimmed">
            <MousePointerClick size={11} style={{ verticalAlign: -1 }} /> Click en una barra para inspeccionar las soluciones de esa generación.
          </Text>
        )}

        {detail && (
          <div>
            <Group gap="xs" mb="xs">
              <Badge size="sm" variant="light" color="brand" radius="sm">
                Generación {detail.gen}
              </Badge>
              <Badge size="sm" variant="light" color="brand">
                {detail.entries.filter((e) => e.p).length} no dominadas
              </Badge>
              <Badge size="sm" variant="light" color="gray">
                {detail.entries.filter((e) => !e.p).length} dominadas (top-25)
              </Badge>
            </Group>
            <Table fz="xs" withTableBorder withColumnBorders highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Solución</Table.Th>
                  <Table.Th>No dominada</Table.Th>
                  <Table.Th>Fitness</Table.Th>
                  {objectiveNames.map((n) => (
                    <Table.Th key={n} ta="center">{objectiveLabel(n)}</Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {detail.entries
                  .slice()
                  .sort((a, b) => Number(b.p) - Number(a.p) || (b.f ?? -1) - (a.f ?? -1))
                  .slice(0, 25)
                  .map((e) => (
                    <Table.Tr key={e.k}>
                      <Table.Td><Text size="xs" ff="monospace" fw={600}>#{e.k.toString(16).slice(-6)}</Text></Table.Td>
                      <Table.Td>
                        {e.p ? (
                          <Badge size="xs" color="brand" variant="filled" radius="sm">Sí</Badge>
                        ) : (
                          <Text size="xs" c="dimmed">—</Text>
                        )}
                      </Table.Td>
                      <Table.Td>{e.f != null ? e.f.toFixed(3) : '—'}</Table.Td>
                      {objectiveNames.map((n) => {
                        const v = e.ov?.[n];
                        return (
                          <Table.Td
                            key={n}
                            ta="center"
                            style={{
                              background: v != null
                                ? `rgba(5, 150, 105, ${0.12 + 0.5 * Math.min(1, Math.max(0, v))})`
                                : undefined,
                            }}
                          >
                            {v != null ? v.toFixed(2) : '—'}
                          </Table.Td>
                        );
                      })}
                    </Table.Tr>
                  ))}
              </Table.Tbody>
            </Table>
          </div>
        )}
      </Stack>
    </Card>
  );
};

export default ParetoEvolutionChart;
