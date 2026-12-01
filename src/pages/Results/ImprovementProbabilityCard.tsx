import { Badge, Card, Center, Group, Loader, Progress, SimpleGrid, Stack, Text } from '@mantine/core';
import { Sparkles } from 'lucide-react';
import { useImprovementProbability } from '../../hooks/useImprovementProbability';
import SectionHeader from '../../components/ui/SectionHeader';

interface ImprovementProbabilityCardProps {
  mode: string;
  algorithmMode?: string | null;
}

const pct = (v?: number | null) => (v == null ? null : `${(v * 100).toFixed(1)}%`);

/**
 * Probabilidad estimada de que la próxima ejecución supere el mejor
 * resultado hasta ahora (Julstrom, GECCO 2004). Compara la distribución
 * de calidad (hipervolumen NSGA / best_fitness ponderado) de todas las
 * ejecuciones completadas del usuario con el mismo modo y algoritmo.
 */
const ImprovementProbabilityCard = ({ mode, algorithmMode }: ImprovementProbabilityCardProps) => {
  const { data, isLoading, error } = useImprovementProbability(mode, algorithmMode);

  if (isLoading) {
    return (
      <Card withBorder padding="lg" radius="lg" className="section-card">
        <Center py="md"><Loader size="sm" /></Center>
      </Card>
    );
  }

  // Sin historial suficiente o error: no mostrar la card (no es bloqueante).
  if (error || !data || data.sample_size === 0) return null;

  const pMain = data.p_next_run_parametric ?? data.p_next_run_nonparametric;
  const pMainIsParametric = data.p_next_run_parametric != null;
  const pNextM = data.p_at_least_one_in_m;
  const pctValue = pMain != null ? Math.min(100, pMain * 100) : 0;

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="md">
        <Group justify="space-between" wrap="wrap">
          <SectionHeader
            title="Probabilidad de mejora"
            description="Qué tan probable es que la próxima ejecución supere el mejor resultado hasta ahora"
            icon={<Sparkles size={18} />}
          />
          <Badge
            size="lg"
            variant="light"
            color={data.reliable ? 'brand' : 'yellow'}
            radius="sm"
          >
            {data.sample_size} ejecución{data.sample_size === 1 ? '' : 'es'} previa{data.sample_size === 1 ? '' : 's'}
          </Badge>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg">
          <div>
            <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }} mb={4}>
              Próxima ejecución
            </Text>
            <Text size="xl" fw={800} ff="monospace" c="brand">
              {pct(pMain) ?? '—'}
            </Text>
            <Text size="xs" c="dimmed">
              {pMainIsParametric ? 'Estimación paramétrica (distribución normal)' : 'Estimación no paramétrica'}
            </Text>
          </div>
          <div>
            <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }} mb={4}>
              Referencia (1/n+1)
            </Text>
            <Text size="xl" fw={700} ff="monospace">
              {pct(data.p_next_run_nonparametric) ?? '—'}
            </Text>
            <Text size="xs" c="dimmed">Probabilidad sin supuestos de distribución</Text>
          </div>
          <div>
            <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }} mb={4}>
              Al menos 1 en {data.m ?? 5}
            </Text>
            <Text size="xl" fw={700} ff="monospace">
              {pct(pNextM) ?? '—'}
            </Text>
            <Text size="xs" c="dimmed">Probabilidad de mejorar en las próximas {data.m ?? 5} corridas</Text>
          </div>
        </SimpleGrid>

        <div>
          <Group justify="space-between" mb={4} wrap="nowrap">
            <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }}>
              Probabilidad de mejora
            </Text>
            <Text size="sm" fw={800} ff="monospace" c="brand">
              {pct(pMain) ?? '—'}
            </Text>
          </Group>
          <Progress
            value={pctValue}
            size="lg"
            radius="xl"
            color={data.reliable ? 'brand' : 'yellow'}
          />
        </div>

        <Text size="xs" c="dimmed">
          Basado en {data.quality_metric === 'hypervolume' ? 'el hipervolumen del frente de Pareto' : 'el mejor fitness'}
          {' '}de {data.sample_size} ejecuciones completadas similares (mejor valor: {data.best?.toFixed(4) ?? '—'}).
          Es una estimación estadística — cuantas más ejecuciones se realicen, más confiable será
          {data.reliable ? '.' : ' (se recomiendan ≥10 para mayor confianza).'}
        </Text>
      </Stack>
    </Card>
  );
};

export default ImprovementProbabilityCard;
