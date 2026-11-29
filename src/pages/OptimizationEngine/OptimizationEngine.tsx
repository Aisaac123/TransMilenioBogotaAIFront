import { useOptimization } from '../../hooks/useOptimization';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Card, Group, SegmentedControl, Stack } from '@mantine/core';
import { ArrowRight, Map as MapIcon, Play, Route as RouteIcon, Settings2, Square } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';
import OperationalParams from './OperationalParams';
import GAParams from './GAParams';
import FitnessSliders from './FitnessSliders';
import VisualizationParams from './VisualizationParams';
import BusinessParams from './BusinessParams';
import ExecutionLogs from '../../components/shared/ExecutionLogs';
import ProgressIndicator from '../../components/shared/ProgressIndicator';
import PageHeader from '../../components/ui/PageHeader';

const OptimizationEngine = () => {
  const navigate = useNavigate();
  const {
    params,
    isRunning,
    isCompleted,
    logs,
    progress,
    updateParams,
    startOptimization,
    stopOptimization
  } = useOptimization();

  const totalFitness = Object.values(params.fitness_weights).reduce((sum, val) => sum + val, 0);
  const isValidFitness = Math.abs(totalFitness - 1.0) < 0.01;

  return (
    <Stack gap="xl">
      <PageHeader
        title="Motor de Optimización"
        description="Configura y ejecuta el algoritmo genético para optimizar rutas"
      />

      <Card withBorder padding="lg" radius="lg">
        <Stack gap="lg">
          <SectionHeader
            title="Modo de Optimización"
            description="Define cómo se agrupan las rutas a generar"
            icon={<Settings2 size={18} />}
          />
          <SegmentedControl
            value={params.mode}
            onChange={(mode) => updateParams({ ...params, mode })}
            disabled={isRunning}
            fullWidth
            data={[
              {
                value: 'individual',
                label: (
                  <Group gap={8} justify="center" wrap="nowrap">
                    <RouteIcon size={15} /> Ruta individual
                  </Group>
                ),
              },
              {
                value: 'map',
                label: (
                  <Group gap={8} justify="center" wrap="nowrap">
                    <MapIcon size={15} /> Por mapa
                  </Group>
                ),
              },
            ]}
          />
        </Stack>
      </Card>

      <OperationalParams
        params={params.operational}
        onChange={(operational) => updateParams({ ...params, operational })}
        disabled={isRunning}
      />
      <GAParams
        params={params.parameters}
        onChange={(parameters) => updateParams({ ...params, parameters })}
        disabled={isRunning}
      />
      <FitnessSliders
        weights={params.fitness_weights}
        onChange={(fitness_weights) => updateParams({ ...params, fitness_weights })}
        disabled={isRunning}
      />
      <VisualizationParams
        params={params.visualization_config || { visualization_graph: 'integrated_osm', enable_visualization: true }}
        onChange={(visualization_config) => updateParams({ ...params, visualization_config })}
        disabled={isRunning}
      />
      <BusinessParams
        params={params.business_config || {}}
        onChange={(business_config) => updateParams({ ...params, business_config })}
        disabled={isRunning}
      />

      <Group gap="sm">
        <Button
          size="lg"
          leftSection={<Play size={18} />}
          onClick={startOptimization}
          disabled={isRunning || !isValidFitness}
          loading={isRunning}
        >
          {isRunning ? 'Ejecutando...' : 'Iniciar Optimización'}
        </Button>
        <Button
          size="lg"
          variant="light"
          color="red"
          leftSection={<Square size={18} />}
          onClick={stopOptimization}
          disabled={!isRunning}
        >
          Detener
        </Button>
        <Button
          size="lg"
          variant="default"
          rightSection={<ArrowRight size={18} />}
          onClick={() => navigate('/results')}
          disabled={!isCompleted}
        >
          Ver Resultados
        </Button>
      </Group>

      {!isValidFitness && (
        <Alert color="yellow" variant="light">
          Los pesos de fitness deben sumar 100% para iniciar la optimización.
        </Alert>
      )}

      <ProgressIndicator progress={progress} isRunning={isRunning} isCompleted={isCompleted} />
      <ExecutionLogs logs={logs} />
    </Stack>
  );
};

export default OptimizationEngine;
