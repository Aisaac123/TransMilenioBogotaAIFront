import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Alert,
  Badge,
  Card,
  Center,
  Group,
  Loader,
  Select,
  Stack,
  Table,
  Text,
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
import { ArrowLeft, GitFork, Trophy } from 'lucide-react';
import { usePareto } from '../../hooks/usePareto';
import type { ParetoSolution } from '../../services/types/optimization.types';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';

const OBJECTIVE_LABELS: Record<string, string> = {
  efficiency: 'Eficiencia',
  equity: 'Equidad',
  coverage: 'Cobertura',
  transfers: 'Transferencias',
  travel_time_real: 'Tiempo viaje',
  operating_cost: 'Costo operativo',
  route_directness: 'Rectitud',
  economy: 'Economía',
  speed: 'Velocidad',
  speed_max: 'Velocidad máx.',
  accessibility: 'Accesibilidad',
  population_density: 'Densidad pob.',
  redundancy: 'Redundancia',
  emissions_estimate: 'Emisiones',
};

const objectiveLabel = (name: string) => OBJECTIVE_LABELS[name] ?? name;

const ParetoExplorer = () => {
  const { executionId } = useParams<{ executionId: string }>();
  const { data, isLoading, error } = usePareto(executionId);

  const objectiveNames = useMemo(() => {
    if (!data?.solutions?.length) return [];
    const names = new Set<string>();
    for (const s of data.solutions) {
      Object.keys(s.objective_vector ?? {}).forEach((k) => names.add(k));
    }
    return [...names];
  }, [data]);

  const [axisX, setAxisX] = useState<string>('');
  const [axisY, setAxisY] = useState<string>('');
  const xKey = axisX || objectiveNames[0] || '';
  const yKey = axisY || objectiveNames[1] || objectiveNames[0] || '';

  const scatterData = useMemo(() => {
    if (!data?.solutions) return [];
    return data.solutions.map((s, i) => ({
      x: s.objective_vector?.[xKey] ?? 0,
      y: s.objective_vector?.[yKey] ?? 0,
      rank: s.topsis_score ?? 0,
      idx: i,
      isPareto: s.is_pareto,
      stops: s.stops?.length ?? 0,
    }));
  }, [data, xKey, yKey]);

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
              Posiciones normalizadas [0,1] — mayor es mejor en ambos ejes.
            </Text>
          </Group>
          <ResponsiveContainer width="100%" height={380}>
            <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis
                type="number" dataKey="x" name={objectiveLabel(xKey)}
                domain={[0, 1]} tickFormatter={(v) => v.toFixed(2)}
              />
              <YAxis
                type="number" dataKey="y" name={objectiveLabel(yKey)}
                domain={[0, 1]} tickFormatter={(v) => v.toFixed(2)}
              />
              <ZAxis range={[60, 60]} />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                formatter={(value, name) => [
                  typeof value === 'number' ? value.toFixed(3) : value,
                  String(name),
                ]}
                labelFormatter={() => ''}
              />
              <Legend />
              <Scatter
                name="Frente de Pareto"
                data={scatterData.filter((d) => d.isPareto)}
                fill="#228be6"
              />
              <Scatter
                name="Dominadas"
                data={scatterData.filter((d) => !d.isPareto)}
                fill="#868e96"
              />
            </ScatterChart>
          </ResponsiveContainer>
        </Stack>
      </Card>

      {/* Tabla de trade-offs */}
      <Card withBorder padding="lg" radius="lg">
        <Stack gap="md">
          <Title order={4}>Tabla de trade-offs</Title>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Rank</Table.Th>
                <Table.Th>Frente</Table.Th>
                <Table.Th>Slot</Table.Th>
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
              {data.solutions.map((s: ParetoSolution) => (
                <Table.Tr key={`${s.slot}-${s.route_index}-${s.rank}`}>
                  <Table.Td>
                    <Badge size="sm" variant="light" color={s.rank <= 3 ? 'yellow' : 'gray'}>
                      #{s.rank}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    {s.is_pareto ? (
                      <Badge size="sm" color="blue" variant="filled">Pareto</Badge>
                    ) : (
                      <Text size="xs" c="dimmed">—</Text>
                    )}
                  </Table.Td>
                  <Table.Td>{s.slot ?? '—'}</Table.Td>
                  <Table.Td>{s.stops?.length ?? 0}</Table.Td>
                  <Table.Td>{s.fitness?.toFixed(3) ?? '—'}</Table.Td>
                  <Table.Td>{s.total_distance?.toFixed(1) ?? '—'}</Table.Td>
                  <Table.Td>{s.total_demand?.toFixed(0) ?? '—'}</Table.Td>
                  <Table.Td>
                    {s.topsis_score != null ? s.topsis_score.toFixed(3) : '—'}
                  </Table.Td>
                  {objectiveNames.map((n) => (
                    <Table.Td key={n}>
                      {s.objective_vector?.[n] != null
                        ? s.objective_vector[n].toFixed(2)
                        : '—'}
                    </Table.Td>
                  ))}
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Stack>
      </Card>

      <Group>
        <Link to="/results" style={{ textDecoration: 'none' }}>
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
