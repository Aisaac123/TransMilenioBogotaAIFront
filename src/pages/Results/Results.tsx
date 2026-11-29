import { useResults } from '../../hooks/useResults';
import { useLocation } from 'react-router-dom';
import { Alert, Button, Center, Loader, Stack, Text } from '@mantine/core';
import { BarChart3, GitFork } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import MapaRutas from './MapaRutas';
import InformacionEjecucion from './InformacionEjecucion';
import RouteDetailsTable from './RouteDetailsTable';
import PageHeader from '../../components/ui/PageHeader';
import EmptyState from '../../components/ui/EmptyState';

const Results = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const executionId = location.state?.selectedExecutionId || localStorage.getItem('last_execution_id');
  const { data, isLoading, error } = useResults(executionId);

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
  const hasError = data.execution.error_message !== null && data.execution.error_message !== undefined;

  if (isFailed || isRunning || (hasError && data.execution.status !== 'completed')) {
    return (
      <Stack gap="lg">
        <Alert color="red" variant="light" title="Ejecución Fallida o Incompleta">
          <Text size="sm" mb="xs">
            La ejecución <Text span ff="monospace" fw={700}>{data.execution.execution_id}</Text>{' '}
            {isFailed ? 'falló' : 'está incompleta'} durante el proceso de optimización.
          </Text>
          {data.execution.error_message && (
            <Text size="sm" ff="monospace" c="dimmed">
              {data.execution.error_message}
            </Text>
          )}
        </Alert>
        <InformacionEjecucion execution={data.execution} kpis={data.kpis} />
      </Stack>
    );
  }

  const isMultiObjective = data.execution.algorithm_mode === 'nsga2' || data.execution.algorithm_mode === 'nsga3';

  return (
    <Stack gap="xl">
      <PageHeader
        title="Resultados de Optimización"
        description="Análisis detallado de las mejoras en el sistema de transporte"
        actions={
          isMultiObjective ? (
            <Button
              variant="light"
              leftSection={<GitFork size={16} />}
              onClick={() => navigate(`/pareto/${data.execution.execution_id}`)}
            >
              Explorar Pareto
            </Button>
          ) : undefined
        }
      />

      <MapaRutas executionId={data.execution.execution_id} />
      <RouteDetailsTable resultsBySlot={data.results_by_slot} />
      <InformacionEjecucion execution={data.execution} kpis={data.kpis} />
    </Stack>
  );
};

export default Results;
