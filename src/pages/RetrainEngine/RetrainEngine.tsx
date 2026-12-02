import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useRetrain } from '../../hooks/useRetrain';
import { useHistory } from '../../hooks/useHistory';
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
import { defaultOptimizationParams } from '../../config/defaultOptimizationParams';
import { useExecutionParams } from './useExecutionParams';

const STATUS_LABELS: Record<string, string> = {
  completed: 'Completada',
  failed: 'Fallida',
  running: 'En curso',
  pending: 'En cola',
  cancelled: 'Detenida',
  canceled: 'Detenida',
};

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

  const loadExecutionParams = useExecutionParams({
    setParams,
    setDistanceBiasOverride,
    setError,
  });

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
