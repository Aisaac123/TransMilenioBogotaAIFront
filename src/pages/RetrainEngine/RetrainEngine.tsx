import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useRetrain } from '../../hooks/useRetrain';
import { useHistory } from '../../hooks/useHistory';
import { resultsApi } from '../../services/api/resultsApi';
import ProgressIndicator from '../../components/shared/ProgressIndicator';
import ExecutionLogs from '../../components/shared/ExecutionLogs';
import OperationalParams from '../OptimizationEngine/OperationalParams';
import GAParams from '../OptimizationEngine/GAParams';
import WeightsSection from '../OptimizationEngine/WeightsSection';
import AlgorithmConfig from '../OptimizationEngine/AlgorithmConfig';
import VisualizationParams from '../OptimizationEngine/VisualizationParams';
import BusinessParams from '../OptimizationEngine/BusinessParams';
import { ArrowRight, CheckCircle2, Database, RefreshCw, Square, XCircle } from 'lucide-react';
import { Alert, Badge, Button, Card, Group, NumberInput, Select, SimpleGrid, Stack, Text } from '@mantine/core';
import PageHeader from '../../components/ui/PageHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import type { BusinessConfig, FitnessWeights } from '../../services/types/optimization.types';
import { defaultOptimizationParams } from '../../config/defaultOptimizationParams';

const RetrainEngine = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isRunning, isCompleted, terminalStatus, logs, progress, stage, workers, startRetrain, stopRetrain, executionId: retrainExecutionId } = useRetrain();
  const historyParams = useMemo(() => ({ status: 'completed' }), []);
  const { history: executions } = useHistory(historyParams);
  const [searchParams] = useSearchParams();
  const [selectedExecutionId, setSelectedExecutionId] = useState<string>(
    () =>
      (location.state as { selectedExecutionId?: string })?.selectedExecutionId ??
      searchParams.get('exec') ??
      ''
  );
  const [additionalGenerations, setAdditionalGenerations] = useState(10);
  const [params, setParams] = useState(defaultOptimizationParams);
  const [error, setError] = useState<string | null>(null);
  // distance_bias_km original de la ejecución (F-02): el backend lo
  // persiste en JSONB con la forma del request (escalar | tupla | preset |
  // rangos). La UI de GAParams solo edita rangos, así que los valores no
  //-array se guardan aparte y se reenvián verbatim al hacer retrain.
  const [distanceBiasOverride, setDistanceBiasOverride] = useState<unknown>(undefined);

  const selectedExecution = useMemo(
    () => executions.find(e => e.execution_id === selectedExecutionId) ?? null,
    [executions, selectedExecutionId]
  );

  const loadExecutionParams = useCallback(async (executionId: string) => {
    try {
      const results = await resultsApi.getResults(executionId);

      if (results.ga_config) {
        const gaConfig = results.ga_config;
        // F-02: reenviar distance_bias_km con su forma original. Solo se
        // vuelca al formulario si es una lista de rangos editable (un
        // rango suelto se normaliza a lista de uno); el resto
        // (escalar/tupla/preset) viaja por distanceBiasOverride.
        const storedBias: unknown = gaConfig.distance_bias_km
          ?? results.parameters?.distance_bias_km;
        const isPlainRange = (v: unknown): v is { min: number; max: number; weight?: number } =>
          !!v && typeof v === 'object' && !Array.isArray(v)
          && 'min' in v && 'max' in v;
        const biasAsList: unknown = isPlainRange(storedBias) ? [storedBias] : storedBias;
        const isRangeList = Array.isArray(biasAsList)
          && biasAsList.every(isPlainRange);
        setDistanceBiasOverride(isRangeList ? undefined : (storedBias ?? undefined));
        setParams(prev => {
          const distanceBias = isRangeList
            ? (biasAsList as typeof prev.parameters.distance_bias_km)
            : prev.parameters.distance_bias_km;

          return {
            ...prev,
            parameters: {
              ...prev.parameters,
              population_size: gaConfig.population_size ?? prev.parameters.population_size,
              generations: gaConfig.generations ?? prev.parameters.generations,
              mutation_rate: gaConfig.mutation_rate ?? prev.parameters.mutation_rate,
              crossover_rate: gaConfig.crossover_rate ?? prev.parameters.crossover_rate,
              elitism_count: gaConfig.elitism_count ?? prev.parameters.elitism_count,
              tournament_size: gaConfig.tournament_size ?? prev.parameters.tournament_size,
              min_route_length: gaConfig.min_route_length ?? prev.parameters.min_route_length,
              max_route_length: gaConfig.max_route_length ?? prev.parameters.max_route_length,
              distance_bias_km: distanceBias,
              max_travel_time_min: gaConfig.max_travel_time_min ?? prev.parameters.max_travel_time_min
            }
          };
        });
      }

      if (results.operational_config) {
        const operationalConfig = results.operational_config;
        setParams(prev => ({
          ...prev,
          operational: {
            service_hours_start: operationalConfig.service_hours_start ?? prev.operational.service_hours_start,
            service_hours_end: operationalConfig.service_hours_end ?? prev.operational.service_hours_end,
            time_slot_interval: operationalConfig.time_slot_interval ?? prev.operational.time_slot_interval,
            num_routes_per_slot: operationalConfig.num_routes_per_slot ?? prev.operational.num_routes_per_slot,
            enable_time_slots: operationalConfig.enable_time_slots ?? prev.operational.enable_time_slots
          },
          parameters: {
            ...prev.parameters,
            bus_capacity: operationalConfig.bus_capacity ?? prev.parameters.bus_capacity
          }
        }));
      }

      if (results.technical_config) {
        const technicalConfig = results.technical_config;
        setParams(prev => ({
          ...prev,
          parameters: {
            ...prev.parameters,
            checkpoint_interval: technicalConfig.checkpoint_interval ?? prev.parameters.checkpoint_interval,
            log_interval: technicalConfig.log_interval ?? prev.parameters.log_interval,
            demand_sample_ratio: technicalConfig.demand_sample_ratio ?? prev.parameters.demand_sample_ratio,
            demand_filter_threshold: technicalConfig.demand_filter_threshold ?? prev.parameters.demand_filter_threshold,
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
        // F-01: el backend ya devuelve los 14 criterios normalizados
        // (CriteriaWeights.to_dict). Antes se sumaban solo 6 y el
        // "remanente" se repartía entre 8 — un retrain "igual" corría con
        // pesos distintos a los de la ejecución original.
        const WEIGHT_KEYS: (keyof FitnessWeights)[] = [
          'efficiency', 'economy', 'equity', 'coverage', 'transfers', 'speed',
          'speed_max', 'route_directness', 'travel_time_real', 'operating_cost',
          'accessibility', 'population_density', 'redundancy', 'emissions_estimate',
        ];
        const restored = Object.fromEntries(
          WEIGHT_KEYS
            .filter(key => fitnessWeights[key] != null)
            .map(key => [key, fitnessWeights[key] as number])
        ) as Partial<FitnessWeights>;
        if (Object.keys(restored).length > 0) {
          setParams(prev => ({
            ...prev,
            fitness_weights: { ...prev.fitness_weights, ...restored },
          }));
        }
      }

      // `results.parameters` mezcla campos GA/operacionales: solo se
      // rescatan las claves que realmente pertenecen a BusinessConfig.
      if (results.parameters) {
        const businessKeys = Object.keys(defaultOptimizationParams.business_config ?? {});
        const businessPatch = Object.fromEntries(
          Object.entries(results.parameters).filter(([k]) => businessKeys.includes(k))
        );
        if (Object.keys(businessPatch).length > 0) {
          setParams(prev => ({
            ...prev,
            business_config: { ...prev.business_config, ...businessPatch } as BusinessConfig,
          }));
        }
      }

      // Restaurar modo cromosoma + bloque multi-objetivo del snapshot
      // (request v2). Sin esto, reentrenar una ejecución 'map' o NSGA
      // degradaría a 'individual'/'weighted' porque `mode` del config
      // sobreescribe optimization_mode en apply_config_dict.
      const chromosomeMode = results.multi_objective?.optimization_mode
        ?? (results.execution?.mode === 'map' ? 'map' : results.execution?.mode === 'mapa' ? 'map' : 'individual');
      const mo = results.multi_objective;
      if (mo) {
        const isNsga = mo.algorithm_mode === 'nsga2' || mo.algorithm_mode === 'nsga3';
        // `island` viaja como flag booleano; island_params puede venir {}.
        // Si venía vacío, el backend aplicó los defaults de IslandParams
        // (num_islands=4, ring, ...): hay que reenviarlos o el retrain
        // resolvería num_islands=1 y apagaría las islas.
        // El backend enciende islas con `island OR island_params` (OR
        // inclusivo), así que el flag solo no basta para apagarlas.
        const islandEnabled = isNsga && (mo.island === true || mo.island_params != null);
        const ISLAND_DEFAULTS = {
          num_islands: 4, topology: 'ring' as const, migration_interval: 5,
          migrants_count: 1, migrant_policy: 'crowding' as const, adaptive: true,
        };
        setParams(prev => ({
          ...prev,
          mode: chromosomeMode,
          algorithm_mode: mo.algorithm_mode ?? prev.algorithm_mode,
          objectives: mo.objectives ?? prev.objectives,
          normalization_mode: mo.normalization_mode ?? prev.normalization_mode,
          nsga_params: mo.nsga_params ?? prev.nsga_params,
          island_params: islandEnabled ? { ...ISLAND_DEFAULTS, ...(mo.island_params ?? {}) } : null,
          // Pesos TOPSIS del AHP: sin restaurarlos el retrain correría con
          // ranking no ponderado aunque la ejecución original sí lo usó.
          objective_weights: mo.objective_weights ?? prev.objective_weights,
        }));
      } else {
        setParams(prev => ({
          ...prev,
          mode: chromosomeMode,
          ...(results.execution?.algorithm_mode
            ? { algorithm_mode: results.execution.algorithm_mode }
            : {}),
        }));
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
      setError(null);
      // Si la ejecución original usaba un distance_bias_km no editable en
      // la UI (escalar/tupla/preset), se reenvía su valor verbatim — la
      // forma determina si el sesgo de distancia está activo (F-02).
      const config = distanceBiasOverride !== undefined
        ? {
            ...params,
            parameters: {
              ...params.parameters,
              distance_bias_km: distanceBiasOverride as typeof params.parameters.distance_bias_km,
            },
          }
        : params;
      startRetrain({
        source_execution_id: selectedExecution.execution_id,
        additional_generations: additionalGenerations,
        config
      });
    }
  };

  const STATUS_LABELS: Record<string, string> = {
    completed: 'Completada',
    failed: 'Fallida',
    running: 'En curso',
    pending: 'En cola',
    cancelled: 'Detenida',
    canceled: 'Detenida',
  };
  const executionOptions = executions.map((exec) => ({
    value: exec.execution_id,
    label: `${exec.execution_id} — ${STATUS_LABELS[exec.status] ?? exec.status}`,
  }));

  return (
    <Stack gap="xl">
      <PageHeader
        title="Reentrenar Modelo"
        description="Continúa el entrenamiento de un modelo existente desde un checkpoint"
      />

      {error && <Alert color="red" variant="light">{error}</Alert>}

      {!isRunning && !isCompleted && (
        <>
          <Card withBorder padding="lg" radius="lg" className="section-card">
            <Stack gap="lg">
              <SectionHeader
                title="Seleccionar Ejecución"
                description="Elige el modelo base y los parámetros de continuación"
                icon={<Database size={18} />}
              />

              <Select
                label="Ejecución a Reentrenar"
                placeholder="Selecciona una ejecución..."
                data={executionOptions}
                value={selectedExecution?.execution_id || null}
                onChange={(value) => setSelectedExecutionId(value ?? '')}
                searchable
              />

              {selectedExecution && (
                <Card withBorder padding="md" radius="lg">
                  <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
                    <div className="spec-tile">
                      <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }} mb={2}>ID</Text>
                      <Text size="sm" fw={600} ff="monospace">{selectedExecution.execution_id.slice(0, 13)}</Text>
                    </div>
                    <div className="spec-tile">
                      <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }} mb={2}>Estado</Text>
                      <Badge
                        variant="light"
                        size="sm"
                        radius="sm"
                        color={selectedExecution.status === 'completed' ? 'green' : selectedExecution.status === 'failed' ? 'red' : 'yellow'}
                        leftSection={selectedExecution.status === 'completed' ? <CheckCircle2 size={12} /> : selectedExecution.status === 'failed' ? <XCircle size={12} /> : undefined}
                      >
                        {STATUS_LABELS[selectedExecution.status] ?? selectedExecution.status}
                      </Badge>
                    </div>
                    <div className="spec-tile">
                      <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }} mb={2}>Fecha</Text>
                      <Text size="sm">{new Date(selectedExecution.timestamp).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</Text>
                    </div>
                    <div className="spec-tile">
                      <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }} mb={2}>Checkpoint</Text>
                      <Text size="sm" c="dimmed">Se usa el modelo guardado de esta ejecución</Text>
                    </div>
                  </SimpleGrid>
                </Card>
              )}

              <NumberInput
                label="Generaciones Adicionales"
                description="Iteraciones extra sobre el checkpoint seleccionado"
                value={additionalGenerations}
                onChange={(v) => setAdditionalGenerations(typeof v === 'number' ? v : 10)}
                min={1}
                max={1000}
                w={240}
              />

              <div>
                <Button
                  variant="filled"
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
                mode={params.mode}
              />
              <GAParams
                params={params.parameters}
                onChange={(parameters) => setParams({ ...params, parameters })}
                disabled={isRunning}
              />
              <WeightsSection
                weights={params.fitness_weights}
                onChange={(fitness_weights) => setParams({ ...params, fitness_weights })}
                disabled={isRunning}
                algorithmMode={params.algorithm_mode}
                chromosomeMode={params.mode}
              />
              <AlgorithmConfig
                params={params}
                onChange={(p) => setParams(p)}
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
              variant="light"
              rightSection={<ArrowRight size={18} />}
              onClick={() => navigate(retrainExecutionId ? `/results/${retrainExecutionId}` : '/results')}
              disabled={!retrainExecutionId && !isCompleted}
            >
              {isRunning ? 'Ver Detalles' : 'Ver Resultados'}
            </Button>
          </Group>

          <ProgressIndicator progress={progress} isRunning={isRunning} isCompleted={isCompleted} terminalStatus={terminalStatus} stage={stage} workers={workers} executionId={retrainExecutionId} />
          <ExecutionLogs logs={logs} />
        </>
      )}
    </Stack>
  );
};

export default RetrainEngine;
