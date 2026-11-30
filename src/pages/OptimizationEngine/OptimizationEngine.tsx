import { useOptimization } from '../../hooks/useOptimization';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Group, Loader, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import { ArrowRight, CheckCircle2, Circle, Map as MapIcon, Play, Route as RouteIcon, Settings2, Square } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';
import OptionCards from '../../components/ui/OptionCards';
import OperationalParams from './OperationalParams';
import GAParams from './GAParams';
import WeightsSection from './WeightsSection';
import AlgorithmConfig from './AlgorithmConfig';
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
  const isNsgaMode = params.algorithm_mode === 'nsga2' || params.algorithm_mode === 'nsga3';
  // En NSGA los pesos no intervienen: el gate de "peso positivo" solo aplica a weighted.
  const canStart = isNsgaMode || totalFitness > 0;

  return (
    <Stack gap="xl">
      <PageHeader
        title="Motor de Optimización"
        description="Configura y ejecuta el algoritmo genético para optimizar rutas"
      />

      {/* Paso 1 · Configuración */}
      <Stack gap="lg">
        <Group gap="sm" align="center">
          <span className="step-badge">1</span>
          <div>
            <Text fw={700} size="sm" style={{ letterSpacing: '-0.01em' }}>
              Configuración
            </Text>
            <Text size="xs" c="dimmed">
              Modo de generación y parámetros del algoritmo
            </Text>
          </div>
        </Group>

        <Card withBorder padding="lg" radius="lg" className="section-card">
          <Stack gap="lg">
            <SectionHeader
              title="Modo de Optimización"
              description="Elige si las rutas se generan por separado o todas juntas"
              icon={<Settings2 size={18} />}
            />
            <OptionCards
              value={params.mode}
              onChange={(mode) => updateParams({ ...params, mode })}
              disabled={isRunning}
              options={[
                {
                  value: 'individual',
                  label: 'Ruta individual',
                  description:
                    'Una ruta independiente por cada franja del día (mañana, tarde, noche).',
                  icon: <RouteIcon size={17} />,
                },
                {
                  value: 'map',
                  label: 'Por mapa',
                  description:
                    'Todas las rutas se optimizan juntas como un solo sistema, cuidando que se conecten bien entre sí.',
                  icon: <MapIcon size={17} />,
                },
              ]}
            />
          </Stack>
        </Card>

        <AlgorithmConfig
          params={params}
          onChange={(p) => updateParams(p)}
          disabled={isRunning}
        />

        <WeightsSection
          weights={params.fitness_weights}
          onChange={(fitness_weights) => updateParams({ ...params, fitness_weights })}
          disabled={isRunning}
          algorithmMode={params.algorithm_mode}
          chromosomeMode={params.mode}
        />

        <SimpleGrid cols={{ base: 1, xl: 2 }} spacing="lg">
          <OperationalParams
            params={params.operational}
            onChange={(operational) => updateParams({ ...params, operational })}
            disabled={isRunning}
            mode={params.mode}
          />
          <VisualizationParams
            params={params.visualization_config || { visualization_graph: 'integrated_osm', enable_visualization: true }}
            onChange={(visualization_config) => updateParams({ ...params, visualization_config })}
            disabled={isRunning}
          />
          <div className="span-full">
            <GAParams
              params={params.parameters}
              onChange={(parameters) => updateParams({ ...params, parameters })}
              disabled={isRunning}
            />
          </div>
          <div className="span-full">
            <BusinessParams
              params={params.business_config || {}}
              onChange={(business_config) => updateParams({ ...params, business_config })}
              disabled={isRunning}
            />
          </div>
        </SimpleGrid>
      </Stack>

      {/* Paso 2 · Ejecución */}
      <Stack gap="lg">
        <Group gap="sm" align="center">
          <span className="step-badge">2</span>
          <div>
            <Text fw={700} size="sm" style={{ letterSpacing: '-0.01em' }}>
              Ejecución
            </Text>
            <Text size="xs" c="dimmed">
              Lanza la optimización y supervisa el progreso
            </Text>
          </div>
        </Group>

        <Paper className="run-bar" radius="lg" px="md" py="sm" withBorder>
          <Group justify="space-between" gap="sm">
            <Group gap="sm" wrap="wrap" style={{ minWidth: 0, flex: 1 }}>
              {isRunning ? (
                <Loader size={14} color="brand" type="dots" />
              ) : isCompleted ? (
                <CheckCircle2 size={15} style={{ color: 'var(--brand)', flexShrink: 0 }} />
              ) : (
                <Circle size={11} style={{ color: 'var(--mantine-color-dimmed)', flexShrink: 0 }} />
              )}
              <Text size="sm" c="dimmed">
                {isRunning
                  ? 'Optimización en ejecución…'
                  : isCompleted
                    ? 'Ejecución completada — revisa los resultados'
                    : canStart
                      ? 'Todo listo para ejecutar'
                      : 'Asigna importancia a un criterio de fitness para iniciar'}
              </Text>
            </Group>
            <Group gap="xs" wrap="wrap" justify="flex-end">
              <Button
                size="md"
                variant="light"
                color="red"
                leftSection={<Square size={15} />}
                onClick={stopOptimization}
                disabled={!isRunning}
              >
                Detener
              </Button>
              <Button
                size="md"
                leftSection={<Play size={16} />}
                onClick={startOptimization}
                disabled={isRunning || !canStart}
                loading={isRunning}
              >
                {isRunning ? 'Ejecutando…' : 'Iniciar Optimización'}
              </Button>
              <Button
                size="md"
                variant="light"
                rightSection={<ArrowRight size={16} />}
                onClick={() => {
                  const lastId = localStorage.getItem('last_execution_id');
                  navigate(lastId ? `/results/${lastId}` : '/results');
                }}
                disabled={!isCompleted}
              >
                Resultados
              </Button>
            </Group>
          </Group>
        </Paper>

        <ProgressIndicator progress={progress} isRunning={isRunning} isCompleted={isCompleted} />
        <ExecutionLogs logs={logs} />
      </Stack>
    </Stack>
  );
};

export default OptimizationEngine;
