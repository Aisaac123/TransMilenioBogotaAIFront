import { useMemo, useState } from 'react';
import { useResults } from '../../hooks/useResults';
import { useLocation, useParams } from 'react-router-dom';
import { Alert, Button, Card, Center, Loader, SimpleGrid, Stack, Text } from '@mantine/core';
import { BarChart3, Dna, GitFork, Scale } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import MapaRutas from './MapaRutas';
import ExecutionLivePanel from './ExecutionLivePanel';
import InformacionEjecucion from './InformacionEjecucion';
import RouteDetailsTable from './RouteDetailsTable';
import FitnessEvolutionChart from '../../components/charts/FitnessEvolutionChart';
import FitnessWeightsChart from '../../components/charts/FitnessWeightsChart';
import ParetoInsight from './ParetoInsight';
import ImprovementProbabilityCard from './ImprovementProbabilityCard';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';
import SectionHeader from '../../components/ui/SectionHeader';

const Results = () => {
  const location = useLocation();
  const { executionId: routeExecutionId } = useParams<{ executionId: string }>();
  const navigate = useNavigate();
  // Prioridad: param de ruta > state de navegación > última ejecución local.
  const executionId =
    routeExecutionId ||
    location.state?.selectedExecutionId ||
    localStorage.getItem('last_execution_id');
  const [refreshKey, setRefreshKey] = useState(0);
  const { data, isLoading, error } = useResults(executionId, refreshKey);

  const populationHistory = useMemo(() => {
    const raw = data?.kpis?.population_fitness_history_json;
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as number[][]) : null;
    } catch {
      return null;
    }
  }, [data?.kpis?.population_fitness_history_json]);

  if (isLoading) {
    return (
      <Center py="xl">
        <Loader size="lg" />
      </Center>
    );
  }

  if (error) {
    return (
      <Alert color="red" variant="light" title="Error">
        {error}
      </Alert>
    );
  }

  if (!data) {
    return (
      <EmptyState
        icon={<BarChart3 size={22} />}
        title="Sin resultados disponibles"
        description="Ejecuta una optimización primero para ver los resultados aquí."
      />
    );
  }

  const isFailed = data.execution.status === 'failed' || data.execution.status === 'error';
  const isRunning = data.execution.status === 'running';

  // Solo una ejecución completada tiene resultados: fallida, en curso,
  // en cola o detenida muestran la vista en vivo (progreso, franjas, logs)
  // en vez de la tabla de KPIs, que solo tiene sentido al terminar.
  if (data.execution.status !== 'completed') {
    return (
      <Stack gap="lg">
        <Alert
          color={isFailed ? 'red' : isRunning ? 'blue' : 'gray'}
          variant="light"
          title={isFailed ? 'Ejecución fallida' : isRunning ? 'Ejecución en curso' : 'Ejecución no completada'}
        >
          <Text size="sm" mb="xs">
            La ejecución <Text span ff="monospace" fw={700}>{data.execution.execution_id}</Text>{' '}
            {isFailed ? 'falló' : isRunning ? 'sigue en curso' : 'no completó'} durante el proceso de optimización.
          </Text>
          {data.execution.error_message && (
            <Text size="sm" ff="monospace" c="dimmed">
              {data.execution.error_message}
            </Text>
          )}
        </Alert>
        <ExecutionLivePanel
          execution={data.execution}
          // Al tocar estado terminal el panel en vivo pide recargar: los
          // resultados aparecen solos en cuanto el backend los persiste.
          onTerminalStatus={() => setRefreshKey((k) => k + 1)}
        />
      </Stack>
    );
  }

  const isMultiObjective = data.execution.algorithm_mode === 'nsga2' || data.execution.algorithm_mode === 'nsga3';

  // En NSGA los pesos no intervienen en la selección (dominancia de Pareto):
  // el gráfico de pesos solo aplica a ejecuciones ponderadas.
  const hasWeights = !isMultiObjective && !!data.fitness_weights && Object.keys(data.fitness_weights).length > 0;
  const showCharts = populationHistory != null || hasWeights;

  return (
    <Stack gap="xl">
      <PageHeader
        title="Resultados de Optimización"
        description="Análisis detallado de las mejoras en el sistema de transporte"
        actions={
          isMultiObjective ? (
            <Button
              variant="filled"
              leftSection={<GitFork size={16} />}
              onClick={() => navigate(`/pareto/${data.execution.execution_id}`)}
            >
              Explorar frente de Pareto
            </Button>
          ) : undefined
        }
      />

      <MapaRutas executionId={data.execution.execution_id} />

      {isMultiObjective && (
        <ParetoInsight
          executionId={data.execution.execution_id}
          improvementPotential={data.kpis?.improvement_potential}
        />
      )}

      {showCharts ? (
        <SimpleGrid cols={{ base: 1, xl: 2 }} spacing="lg">
          {populationHistory && (
            <Card
              withBorder
              padding="lg"
              radius="lg"
              className="section-card"
              // En modo ponderado el chart de fitness es la vista principal:
              // ocupa todo el ancho de la grilla en vez de media columna.
              style={!isMultiObjective ? { gridColumn: '1 / -1' } : undefined}
            >
              <Stack gap="md">
                <SectionHeader
                  title="Evolución del Fitness"
                  description="Promedio de la población por generación con rango min–max"
                  icon={<Dna size={18} />}
                />
                <FitnessEvolutionChart populationHistory={populationHistory} />
              </Stack>
            </Card>
          )}
          <ImprovementProbabilityCard
            mode={data.execution.mode}
            algorithmMode={data.execution.algorithm_mode}
          />
          {hasWeights && (
            <Card withBorder padding="lg" radius="lg" className="section-card">
              <Stack gap="md">
                <SectionHeader
                  title="Pesos de Fitness Aplicados"
                  description="Distribución de importancia de los criterios en esta ejecución"
                  icon={<Scale size={18} />}
                />
                <FitnessWeightsChart weights={data.fitness_weights} />
              </Stack>
            </Card>
          )}
        </SimpleGrid>
      ) : (
        <ImprovementProbabilityCard
          mode={data.execution.mode}
          algorithmMode={data.execution.algorithm_mode}
        />
      )}

      <RouteDetailsTable resultsBySlot={data.results_by_slot} />
      <InformacionEjecucion execution={data.execution} kpis={data.kpis} />
    </Stack>
  );
};

export default Results;
