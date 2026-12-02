import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Alert,
  Badge,
  Card,
  Center,
  Group,
  Loader,
  Select,
  Stack,
  Text,
} from '@mantine/core';
import { ArrowLeft, GitFork, Trophy } from 'lucide-react';
import { usePareto } from '../../hooks/usePareto';
import { objectiveLabel } from '../../components/charts/objectiveLabels';
import { computePeaks, solutionLabel } from '../../utils/pareto';
import ParetoScatterChart, { type ParetoScatterPoint } from './ParetoScatterChart';
import ParetoSolutionDrawer from './ParetoSolutionDrawer';
import ParetoSolutionsTable from './ParetoSolutionsTable';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';

const ParetoExplorer = () => {
  const { executionId } = useParams<{ executionId: string }>();
  const { data, isLoading, error } = usePareto(executionId);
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

  const scatterData = useMemo<ParetoScatterPoint[]>(() => {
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
          <ParetoScatterChart
            scatterData={scatterData}
            xKey={xKey}
            yKey={yKey}
            onPointClick={setSelectedIdx}
          />
        </Stack>
      </Card>

      <ParetoSolutionsTable
        solutions={data.solutions}
        objectiveNames={objectiveNames}
        peaks={peaks}
        onSelect={setSelectedIdx}
      />

      <ParetoSolutionDrawer
        selected={selected}
        selectedIdx={selectedIdx}
        objectiveNames={objectiveNames}
        peaks={peaks}
        executionId={executionId}
        onClose={() => setSelectedIdx(null)}
      />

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
