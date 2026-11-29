import { Badge, Card, Center, Group, Loader, SimpleGrid, Stack, Text } from '@mantine/core';
import { Crosshair, GitFork, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePareto } from '../../hooks/usePareto';
import ObjectiveRadarChart from '../../components/charts/ObjectiveRadarChart';
import { OBJECTIVE_LABELS } from '../../components/charts/objectiveLabels';
import SectionHeader from '../../components/ui/SectionHeader';

interface ParetoInsightProps {
  executionId: string;
}

/**
 * Resumen visual del frente de Pareto para ejecuciones NSGA-II/III:
 * radar del vector de objetivos de la mejor solución TOPSIS + badges
 * del frente. Se oculta si la ejecución no tiene frente persistido.
 */
const ParetoInsight = ({ executionId }: ParetoInsightProps) => {
  const { data, isLoading, error } = usePareto(executionId);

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

  if (!best?.objective_vector) return null;

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <Group justify="space-between" wrap="wrap">
          <SectionHeader
            title="Frente de Pareto"
            description={`Mejor compromiso TOPSIS: solución #${best.rank} de ${data.count} evaluadas`}
            icon={<GitFork size={18} />}
          />
          <Group gap="xs">
            <Badge size="lg" variant="light" color="brand">
              {data.pareto_count} en el frente
            </Badge>
            <Badge size="lg" variant="light" color="yellow" leftSection={<Trophy size={12} />}>
              TOPSIS {best.topsis_score?.toFixed(3)}
            </Badge>
            <Link to={`/pareto/${executionId}`} style={{ textDecoration: 'none' }}>
              <Badge
                size="lg"
                variant="light"
                color="gray"
                leftSection={<Crosshair size={12} />}
                style={{ cursor: 'pointer' }}
              >
                Explorar
              </Badge>
            </Link>
          </Group>
        </Group>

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
      </Stack>
    </Card>
  );
};

export default ParetoInsight;
