import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useRetrain } from '../../hooks/useRetrain';
import { useHistory } from '../../hooks/useHistory';
import { resultsApi } from '../../services/api/resultsApi';
import ProgressIndicator from '../../components/shared/ProgressIndicator';
import ExecutionLogs from '../../components/shared/ExecutionLogs';
import OperationalParams from '../OptimizationEngine/OperationalParams';
import GAParams from '../OptimizationEngine/GAParams';
import FitnessSliders from '../OptimizationEngine/FitnessSliders';
import VisualizationParams from '../OptimizationEngine/VisualizationParams';
import BusinessParams from '../OptimizationEngine/BusinessParams';
import { ArrowRight, RefreshCw, Square } from 'lucide-react';
import { Alert, Badge, Button, Card, Group, NumberInput, Select, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import type { BusinessConfig, OptimizationParams } from '../../services/types/optimization.types';

const DEFAULT_PARAMS: OptimizationParams = {
  operational: {
    service_hours_start: 5,
    service_hours_end: 23,
    time_slot_interval: 30,
    num_routes_per_slot: 10,
    enable_time_slots: true
  },
  parameters: {
    population_size: 100,
    generations: 50,
    mutation_rate: 0.1,
    crossover_rate: 0.9,
    elitism_count: 5,
    tournament_size: 3,
    min_route_length: 5,
    max_route_length: 30,
    distance_bias_km: [{ min: 0, max: 5, weight: 1.0 }],
    enable_dijkstra_decoding: true,
    max_travel_time_min: 60,
    bus_capacity: 80,
    checkpoint_interval: 10,
    log_interval: 1,
    demand_sample_ratio: 1.0,
    demand_filter_threshold: 0,
    enable_numpy_vectorization: true,
    enable_spatial_index: true,
    enable_performance_timer: false,
    enable_connectivity_validation: true,
    connectivity_penalty: 1000
  },
  fitness_weights: {
    efficiency: 0.15,
    economy: 0.15,
    equity: 0.1,
    coverage: 0.15,
    transfers: 0.1,
    speed: 0.1,
    speed_max: 0.05,
    road_capacity: 0.05,
    road_class: 0.05,
    travel_time_real: 0.05,
    operating_cost: 0.05,
    frequency: 0.05,
    accessibility: 0.05,
    bus_type_compatibility: 0.05,
    population_density: 0.05,
    redundancy: 0.05
  },
  visualization_config: {
    visualization_graph: 'integrated_osm',
    enable_visualization: true
  },
  business_config: {
    morning_peak_start: 7,
    morning_peak_end: 9,
    afternoon_peak_start: 17,
    afternoon_peak_end: 19,
    peak_hour_speed_factor: 0.7,
    urban_default_speed: 30,
    highway_default_speed: 60,
    trunk_default_speed: 40,
    residential_default_speed: 20,
    max_speed: 80,
    crs_target: 'EPSG:4326',
    crs_source: 'EPSG:4326',
    min_stops: 10,
    max_stops: 50,
    min_routes_per_stop: 2,
    max_distance: 20000,
    min_distance: 1000,
    demand_default: 100,
    demand_min_threshold: 10,
    demand_max_threshold: 1000,
    demand_peak_hour_factor: 1.5,
    stratification_default: 3,
    stratification_buckets: null,
    stratification_weights: null,
    max_transfers: 3,
    transfer_average_time: 5,
    coverage_stop_radius: 500,
    coverage_min: 0.7,
    coverage_target: 0.9
  },
  mode: 'individual'
};

const RetrainEngine = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isRunning, isCompleted, logs, progress, startRetrain, stopRetrain } = useRetrain();
  const historyParams = useMemo(() => ({ status: 'completed' }), []);
  const { history: executions } = useHistory(historyParams);
  const [selectedExecutionId, setSelectedExecutionId] = useState<string>(
    () => (location.state as { selectedExecutionId?: string })?.selectedExecutionId ?? ''
  );
  const [checkpointPath, setCheckpointPath] = useState<string | null>(null);
  const [additionalGenerations, setAdditionalGenerations] = useState(10);
  const [params, setParams] = useState<OptimizationParams>(DEFAULT_PARAMS);
  const [error, setError] = useState<string | null>(null);

  const selectedExecution = useMemo(
    () => executions.find(e => e.execution_id === selectedExecutionId) ?? null,
    [executions, selectedExecutionId]
  );

  const loadExecutionParams = useCallback(async (executionId: string) => {
    try {
      const results = await resultsApi.getResults(executionId);

      if (results.ga_config) {
        const gaConfig = results.ga_config;
        setParams(prev => {
          let distanceBias = prev.parameters.distance_bias_km;
          if (gaConfig.distance_bias_km) {
            if (Array.isArray(gaConfig.distance_bias_km)) {
              distanceBias = gaConfig.distance_bias_km;
            } else if (typeof gaConfig.distance_bias_km === 'object') {
              distanceBias = [gaConfig.distance_bias_km];
            } else if (typeof gaConfig.distance_bias_km === 'number') {
              distanceBias = [{ min: 0, max: gaConfig.distance_bias_km, weight: 1.0 }];
            }
          }

          return {
            ...prev,
            parameters: {
              ...prev.parameters,
              population_size: gaConfig.population_size || prev.parameters.population_size,
              generations: gaConfig.generations || prev.parameters.generations,
              mutation_rate: gaConfig.mutation_rate || prev.parameters.mutation_rate,
              crossover_rate: gaConfig.crossover_rate || prev.parameters.crossover_rate,
              elitism_count: gaConfig.elitism_count || prev.parameters.elitism_count,
              tournament_size: gaConfig.tournament_size || prev.parameters.tournament_size,
              min_route_length: gaConfig.min_route_length || prev.parameters.min_route_length,
              max_route_length: gaConfig.max_route_length || prev.parameters.max_route_length,
              distance_bias_km: distanceBias,
              enable_dijkstra_decoding: gaConfig.enable_dijkstra_decoding ?? prev.parameters.enable_dijkstra_decoding,
              max_travel_time_min: gaConfig.max_travel_time_min || prev.parameters.max_travel_time_min
            }
          };
        });
      }

      if (results.operational_config) {
        const operationalConfig = results.operational_config;
        setParams(prev => ({
          ...prev,
          operational: {
            service_hours_start: operationalConfig.service_hours_start || prev.operational.service_hours_start,
            service_hours_end: operationalConfig.service_hours_end || prev.operational.service_hours_end,
            time_slot_interval: operationalConfig.time_slot_interval || prev.operational.time_slot_interval,
            num_routes_per_slot: operationalConfig.num_routes_per_slot || prev.operational.num_routes_per_slot,
            enable_time_slots: operationalConfig.enable_time_slots ?? prev.operational.enable_time_slots
          },
          parameters: {
            ...prev.parameters,
            bus_capacity: operationalConfig.bus_capacity || prev.parameters.bus_capacity
          }
        }));
      }

      if (results.technical_config) {
        const technicalConfig = results.technical_config;
        setParams(prev => ({
          ...prev,
          parameters: {
            ...prev.parameters,
            checkpoint_interval: technicalConfig.checkpoint_interval || prev.parameters.checkpoint_interval,
            log_interval: technicalConfig.log_interval || prev.parameters.log_interval,
            demand_sample_ratio: technicalConfig.demand_sample_ratio || prev.parameters.demand_sample_ratio,
            demand_filter_threshold: technicalConfig.demand_filter_threshold || prev.parameters.demand_filter_threshold,
            enable_numpy_vectorization: technicalConfig.enable_numpy_vectorization ?? prev.parameters.enable_numpy_vectorization,
            enable_spatial_index: technicalConfig.enable_spatial_index ?? prev.parameters.enable_spatial_index,
            enable_performance_timer: technicalConfig.enable_performance_timer ?? prev.parameters.enable_performance_timer
          },
          visualization_config: {
            visualization_graph: technicalConfig.visualization_graph || (prev.visualization_config?.visualization_graph || 'integrated_osm'),
            enable_visualization: technicalConfig.enable_visualization ?? (prev.visualization_config?.enable_visualization ?? true)
          }
        }));
      }

      if (results.fitness_weights) {
        const fitnessWeights = results.fitness_weights;
        setParams(prev => {
          const backendSum =
            (fitnessWeights.efficiency || 0) +
            (fitnessWeights.economy || 0) +
            (fitnessWeights.equity || 0) +
            (fitnessWeights.coverage || 0) +
            (fitnessWeights.transfers || 0) +
            (fitnessWeights.speed || 0);

          const remainder = Math.max(0, 1 - backendSum);

          const missingFields = [
            'speed_max', 'road_capacity', 'road_class', 'travel_time_real',
            'operating_cost', 'frequency', 'accessibility', 'bus_type_compatibility',
            'population_density', 'redundancy'
          ];
          const defaultValue = remainder / missingFields.length;

          return {
            ...prev,
            fitness_weights: {
              ...prev.fitness_weights,
              efficiency: fitnessWeights.efficiency !== undefined ? fitnessWeights.efficiency : prev.fitness_weights.efficiency,
              economy: fitnessWeights.economy !== undefined ? fitnessWeights.economy : prev.fitness_weights.economy,
              equity: fitnessWeights.equity !== undefined ? fitnessWeights.equity : prev.fitness_weights.equity,
              coverage: fitnessWeights.coverage !== undefined ? fitnessWeights.coverage : prev.fitness_weights.coverage,
              transfers: fitnessWeights.transfers !== undefined ? fitnessWeights.transfers : prev.fitness_weights.transfers,
              speed: fitnessWeights.speed !== undefined ? fitnessWeights.speed : prev.fitness_weights.speed,
              speed_max: fitnessWeights.speed_max !== undefined ? fitnessWeights.speed_max : defaultValue,
              road_capacity: fitnessWeights.road_capacity !== undefined ? fitnessWeights.road_capacity : defaultValue,
              road_class: fitnessWeights.road_class !== undefined ? fitnessWeights.road_class : defaultValue,
              travel_time_real: fitnessWeights.travel_time_real !== undefined ? fitnessWeights.travel_time_real : defaultValue,
              operating_cost: fitnessWeights.operating_cost !== undefined ? fitnessWeights.operating_cost : defaultValue,
              frequency: fitnessWeights.frequency !== undefined ? fitnessWeights.frequency : defaultValue,
              accessibility: fitnessWeights.accessibility !== undefined ? fitnessWeights.accessibility : defaultValue,
              bus_type_compatibility: fitnessWeights.bus_type_compatibility !== undefined ? fitnessWeights.bus_type_compatibility : defaultValue,
              population_density: fitnessWeights.population_density !== undefined ? fitnessWeights.population_density : defaultValue,
              redundancy: fitnessWeights.redundancy !== undefined ? fitnessWeights.redundancy : defaultValue
            }
          };
        });
      }

      if (results.parameters) {
        setParams(prev => ({
          ...prev,
          business_config: {
            ...prev.business_config,
            ...(results.parameters as Partial<BusinessConfig> | undefined)
          }
        }));
      }

      if (results.kpis && results.kpis.last_checkpoint) {
        setCheckpointPath(results.kpis.last_checkpoint);
      }
    } catch {
      setError('Error al cargar los parámetros de la ejecución seleccionada.');
    }
  }, []);

  useEffect(() => {
    if (!selectedExecutionId) return;
    const executionId = selectedExecutionId;
    void Promise.resolve().then(() => loadExecutionParams(executionId));
  }, [selectedExecutionId, loadExecutionParams]);

  const handleStartRetrain = () => {
    if (selectedExecution) {
      if (!checkpointPath) {
        setError('No se puede reentrenar: no hay checkpoint disponible para esta ejecución.');
        return;
      }
      setError(null);
      startRetrain({
        checkpoint_path: checkpointPath,
        additional_generations: additionalGenerations,
        config: params
      });
    }
  };

  const executionOptions = executions.map((exec) => ({
    value: exec.execution_id,
    label: `${exec.execution_id} - ${exec.status}`,
  }));

  return (
    <Stack gap="xl">
      <div>
        <Title order={2}>Reentrenar Modelo</Title>
        <Text c="dimmed" size="sm">
          Continúa el entrenamiento de un modelo existente desde un checkpoint
        </Text>
      </div>

      {error && <Alert color="red" variant="light">{error}</Alert>}

      {!isRunning && !isCompleted && (
        <>
          <Card withBorder padding="lg" radius="md">
            <Stack gap="md">
              <Text fw={700} size="lg">Seleccionar Ejecución</Text>

              <Select
                label="Ejecución a Reentrenar"
                placeholder="Selecciona una ejecución..."
                data={executionOptions}
                value={selectedExecution?.execution_id || null}
                onChange={(value) => setSelectedExecutionId(value ?? '')}
                searchable
              />

              {selectedExecution && (
                <Card withBorder padding="md" radius="md">
                  <SimpleGrid cols={{ base: 2, sm: 4 }}>
                    <div>
                      <Text size="xs" c="dimmed">ID</Text>
                      <Text size="sm" fw={600}>{selectedExecution.execution_id}</Text>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Estado</Text>
                      <Badge variant="light" color="gray">{selectedExecution.status}</Badge>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Fecha</Text>
                      <Text size="sm">{new Date(selectedExecution.timestamp).toLocaleString('es-CO')}</Text>
                    </div>
                    <div>
                      <Text size="xs" c="dimmed">Checkpoint</Text>
                      <Text size="sm" ff="monospace" lineClamp={1}>/data/checkpoints/{selectedExecution.execution_id}.pkl</Text>
                    </div>
                  </SimpleGrid>
                </Card>
              )}

              <NumberInput
                label="Generaciones Adicionales"
                value={additionalGenerations}
                onChange={(v) => setAdditionalGenerations(typeof v === 'number' ? v : 10)}
                min={1}
                max={1000}
                w={200}
              />

              <div>
                <Button
                  leftSection={<RefreshCw size={18} />}
                  onClick={handleStartRetrain}
                  disabled={!selectedExecution}
                  size="lg"
                >
                  Iniciar Reentrenamiento
                </Button>
              </div>
            </Stack>
          </Card>

          {selectedExecution && (
            <>
              <OperationalParams
                params={params.operational}
                onChange={(operational) => setParams({ ...params, operational })}
                disabled={isRunning}
              />
              <GAParams
                params={params.parameters}
                onChange={(parameters) => setParams({ ...params, parameters })}
                disabled={isRunning}
              />
              <FitnessSliders
                weights={params.fitness_weights}
                onChange={(fitness_weights) => setParams({ ...params, fitness_weights })}
                disabled={isRunning}
              />
              <VisualizationParams
                params={params.visualization_config || { visualization_graph: 'integrated_osm', enable_visualization: true }}
                onChange={(visualization_config) => setParams({ ...params, visualization_config })}
                disabled={isRunning}
              />
              <BusinessParams
                params={params.business_config || {}}
                onChange={(business_config) => setParams({ ...params, business_config })}
                disabled={isRunning}
              />
            </>
          )}
        </>
      )}

      {(isRunning || isCompleted) && (
        <>
          <Group gap="sm">
            <Button
              size="lg"
              variant="light"
              color="red"
              leftSection={<Square size={18} />}
              onClick={stopRetrain}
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

          <ProgressIndicator progress={progress} isRunning={isRunning} isCompleted={isCompleted} />
          <ExecutionLogs logs={logs} />
        </>
      )}
    </Stack>
  );
};

export default RetrainEngine;
