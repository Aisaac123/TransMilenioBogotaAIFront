import { useMemo, useState } from 'react';
import {
  Badge,
  Card,
  Center,
  Group,
  Loader,
  Progress,
  Select,
  SimpleGrid,
  Stack,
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
import { Crosshair, GitFork, Sparkles, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePareto } from '../../hooks/usePareto';
import { useChartTheme } from '../../hooks/useChartTheme';
import ObjectiveRadarChart from '../../components/charts/ObjectiveRadarChart';
import { OBJECTIVE_LABELS, objectiveLabel } from '../../components/charts/objectiveLabels';
import SectionHeader from '../../components/ui/SectionHeader';

interface ParetoInsightProps {
  executionId: string;
  /** Brecha del frente (NN máx/media) desde KPIs; null si no aplica. */
  improvementPotential?: number | null;
}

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

/**
 * Resumen visual del frente de Pareto para ejecuciones NSGA-II/III:
 * radar del vector de objetivos de la mejor solución TOPSIS, scatter del
 * frente completo (ejes seleccionables) y gauge de potencial de mejora.
 * Se oculta si la ejecución no tiene frente persistido.
 */
const ParetoInsight = ({ executionId, improvementPotential }: ParetoInsightProps) => {
  const { data, isLoading, error } = usePareto(executionId);
  const theme = useMantineTheme();
  const chart = useChartTheme();
  const [axisX, setAxisX] = useState('');
  const [axisY, setAxisY] = useState('');

  const objectiveNames = useMemo(() => {
    if (!data?.solutions?.length) return [];
    const names = new Set<string>();
    for (const s of data.solutions) {
      Object.keys(s.objective_vector ?? {}).forEach((k) => names.add(k));
    }
    return [...names];
  }, [data]);

  const xKey = axisX || objectiveNames[0] || '';
  const yKey = axisY || objectiveNames[1] || objectiveNames[0] || '';

  const scatterData = useMemo(() => {
    if (!data?.solutions) return [];
    return data.solutions.map((s) => ({
      x: s.objective_vector?.[xKey] ?? 0,
      y: s.objective_vector?.[yKey] ?? 0,
      rank: s.rank,
      topsis: s.topsis_score ?? 0,
      isPareto: s.is_pareto,
    }));
  }, [data, xKey, yKey]);

  const axisOptions = objectiveNames.map((n) => ({ value: n, label: objectiveLabel(n) }));
  const potential = potentialMeta(improvementPotential);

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

        {/* Frente completo: dispersión de todas las soluciones evaluadas */}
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
                w={200}
                allowDeselect={false}
              />
              <Select
                size="xs"
                data={axisOptions}
                value={yKey}
                onChange={(v) => v && setAxisY(v)}
                w={200}
                allowDeselect={false}
              />
            </Group>
          </Group>
          <ResponsiveContainer width="100%" height={260}>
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
                        {d.isPareto ? 'Frente de Pareto' : 'Dominada'} · rank #{d.rank}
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
              <Scatter name="Frente de Pareto" data={scatterData.filter((d) => d.isPareto)} fill={chart.brand} fillOpacity={0.9} stroke={chart.isDark ? '#0b0907' : '#ffffff'} strokeWidth={1.5} />
              <Scatter name="Dominadas" data={scatterData.filter((d) => !d.isPareto)} fill={chart.dimmed} fillOpacity={0.5} stroke={chart.isDark ? '#0b0907' : '#ffffff'} strokeWidth={1} />
            </ScatterChart>
          </ResponsiveContainer>
          <Text size="xs" c="dimmed" mt={4}>
            Cada punto es una solución evaluada; los esmeralda no son dominadas por ninguna otra en TODOS los criterios.
            Cambia los ejes para explorar otros cruces del frente.
          </Text>
        </div>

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
  );
};

export default ParetoInsight;
