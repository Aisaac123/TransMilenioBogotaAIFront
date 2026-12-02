import { useMemo, useState } from 'react';
import {
  Badge,
  Card,
  Center,
  Group,
  Loader,
  Select,
  SimpleGrid,
  Stack,
  Text,
} from '@mantine/core';
import { Crosshair, GitFork, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePareto } from '../../hooks/usePareto';
import ParetoEvolutionChart from './ParetoEvolutionChart';
import ObjectiveRadarChart from '../../components/charts/ObjectiveRadarChart';
import { OBJECTIVE_LABELS, objectiveLabel } from '../../components/charts/objectiveLabels';
import SectionHeader from '../../components/ui/SectionHeader';
import { computePeaks } from '../../utils/pareto';
import ParetoInsightScatter, { type InsightScatterPoint } from './ParetoInsightScatter';
import ParetoObjectivesMatrix, { MATRIX_ROW_LIMIT, type MatrixRow } from './ParetoObjectivesMatrix';
import ParetoPeaksAndPotential from './ParetoPeaksAndPotential';

interface ParetoInsightProps {
  executionId: string;
  /** Brecha del frente (NN máx/media) desde KPIs; null si no aplica. */
  improvementPotential?: number | null;
}

/**
 * Resumen visual del frente de Pareto para ejecuciones NSGA-II/III:
 * radar TOPSIS + scatter con picos, matriz de objetivos por solución y
 * perfil en barras de la solución seleccionada.
 */
const ParetoInsight = ({ executionId, improvementPotential }: ParetoInsightProps) => {
  const { data, isLoading, error } = usePareto(executionId);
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
  const scatterData = useMemo<InsightScatterPoint[]>(() => {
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

  // Matriz: frente primero, luego por TOPSIS descendente.
  const matrixRows = useMemo<MatrixRow[]>(() => {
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
            <ParetoInsightScatter
              scatterData={scatterData}
              solutions={data.solutions}
              xKey={xKey}
              yKey={yKey}
            />
            <Text size="xs" c="dimmed" mt={4}>
              Cada punto es una solución evaluada; esmeralda = no dominada en ningún criterio,
              gris = dominada, estrella dorada = solución que alcanza el mejor valor en alguno de los ejes.
            </Text>
          </div>

          <ParetoPeaksAndPotential
            peaks={peaks}
            solutions={data.solutions}
            improvementPotential={improvementPotential}
            onSelect={setSelectedIdx}
          />
        </Stack>
      </Card>

      {/* --- Tarjeta 1b: evolución del frente por generación --- */}
      <ParetoEvolutionChart executionId={executionId} />

      <ParetoObjectivesMatrix
        matrixRows={matrixRows}
        objectiveNames={objectiveNames}
        peaks={peaks}
        selectedIdx={selectedIdx}
        selected={selected}
        totalSolutions={data.solutions.length}
        paretoCount={data.pareto_count}
        onSelect={setSelectedIdx}
      />
    </Stack>
  );
};

export default ParetoInsight;
