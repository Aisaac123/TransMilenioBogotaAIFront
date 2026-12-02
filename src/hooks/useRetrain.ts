import { useState, useCallback, useRef } from 'react';
import type { ExecutionWorkerProgress, OptimizationParams, OptimizationStatus } from '../services/types/optimization.types';
import { optimizationApi } from '../services/api/optimizationApi';
import { API_CONFIG, API_ENDPOINTS } from '../config/api';
import { useWebSocket } from './useWebSocket';
import { executionStageLabel } from '../utils/executionStage';

interface WebSocketLog {
  timestamp: string;
  level: string;
  source: string;
  type: string;
  message: string;
}

interface RetrainParams {
  source_execution_id?: string;
  checkpoint_path?: string;
  additional_generations: number;
  config?: OptimizationParams;
}

const TERMINAL_STATUSES = ['completed', 'failed', 'cancelled', 'canceled'];
const MAX_LOG_LINES = 2000;

const wsBase = () => API_CONFIG.BASE_URL.replace(/^http/, 'ws');

export const useRetrain = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  // Estado terminal real (completed/failed/cancelled) para el badge de la UI.
  const [terminalStatus, setTerminalStatus] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<string | null>(null);
  const [workers, setWorkers] = useState<ExecutionWorkerProgress[]>([]);
  const [executionId, setExecutionId] = useState<string | null>(null);
  const [logsWsUrl, setLogsWsUrl] = useState<string | null>(null);
  const runningRef = useRef(false);
  const lastGenerationRef = useRef<number | null>(null);
  const lastStageRef = useRef<string | null>(null);

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev.slice(-(MAX_LOG_LINES - 1)), `[${timestamp}] ${message}`]);
  }, []);

  const finishIfTerminal = useCallback((statusValue: string) => {
    if (!TERMINAL_STATUSES.includes(statusValue)) return false;
    runningRef.current = false;
    setIsRunning(false);
    setTerminalStatus(statusValue);
    if (statusValue === 'completed') {
      setIsCompleted(true);
      addLog('Reentrenamiento completado exitosamente');
    } else {
      addLog(`Reentrenamiento finalizado: ${statusValue}`);
    }
    return true;
  }, [addLog]);

  const processLog = useCallback((log: WebSocketLog) => {
    // El % lo reporta /ws/status (fracción ponderada por tarea); las líneas
    // "[progreso]" del log usan otra escala (15->80) y pelearían con ella.
    const timestamp = new Date(log.timestamp).toLocaleTimeString();
    setLogs(prev => [...prev.slice(-(MAX_LOG_LINES - 1)), `[${timestamp}] [${log.level.toUpperCase()}] ${log.message}`]);
  }, []);

  // Canal 1: logs en vivo. El estado terminal lo resuelve /ws/status.
  const handleLogsMessage = useCallback((raw: string) => {
    try {
      processLog(JSON.parse(raw) as WebSocketLog);
    } catch (error) {
      console.error('Error al procesar mensaje WebSocket:', error);
    }
  }, [processLog]);

  useWebSocket({
    url: logsWsUrl,
    enabled: isRunning && !!logsWsUrl,
    onMessage: handleLogsMessage,
    onOpen: () => addLog('Conectado al streaming de logs en tiempo real'),
  });

  // Canal 2: estado/progreso (WS, sin polling).
  const statusWsUrl = executionId
    ? `${wsBase()}${API_ENDPOINTS.WS_STATUS(executionId)}`
    : null;

  const handleStatusMessage = useCallback((raw: string) => {
    try {
      const status = JSON.parse(raw) as OptimizationStatus & { type?: string };
      if (status.type !== 'status' || !status.execution_id) return;
      if (typeof status.progress === 'number') setProgress(status.progress);
      if (Array.isArray(status.workers)) setWorkers(status.workers);

      // Etapa de arranque (efímera): se limpia cuando ya corre la gen 0.
      const nextStage = status.stage ?? null;
      if (nextStage !== lastStageRef.current) {
        lastStageRef.current = nextStage;
        setStage(nextStage);
        const label = executionStageLabel(nextStage);
        if (label) addLog(label);
      }

      const gen = status.current_generation;
      if (gen != null && gen !== lastGenerationRef.current) {
        lastGenerationRef.current = gen;
        addLog(
          `Generación ${gen}/${status.total_generations ?? '?'} — ` +
          `mejor fitness: ${status.best_fitness != null ? status.best_fitness.toFixed(4) : 'N/A'}`
        );
      }
      finishIfTerminal(status.status);
    } catch {
      // Mensaje no-JSON: ignorar.
    }
  }, [addLog, finishIfTerminal]);

  useWebSocket({
    url: statusWsUrl,
    enabled: isRunning && !!executionId,
    onMessage: handleStatusMessage,
  });

  const startRetrain = useCallback(async (params: RetrainParams) => {
    try {
      setIsRunning(true);
      runningRef.current = true;
      setIsCompleted(false);
      setTerminalStatus(null);
      setProgress(0);
      setStage(null);
      setWorkers([]);
      setLogs([]);
      setExecutionId(null);
      setLogsWsUrl(null);
      lastGenerationRef.current = null;
      lastStageRef.current = null;

      addLog('Iniciando reentrenamiento...');
      addLog(`Ejecución base: ${params.source_execution_id ?? params.checkpoint_path ?? 'N/A'}`);
      addLog(`Generaciones adicionales: ${params.additional_generations}`);

      // El contrato v1 de retrain espera el bloque MO anidado en
      // `config.multi_objective` (no los campos planos de OptimizationParams).
      let config: OptimizationParams | undefined;
      if (params.config) {
        const { algorithm_mode, objectives, normalization_mode, nsga_params, island_params, objective_weights, ...rest } = params.config;
        const isNsga = algorithm_mode === 'nsga2' || algorithm_mode === 'nsga3';
        config = {
          ...rest,
          multi_objective: {
            algorithm_mode: algorithm_mode ?? 'weighted',
            objectives: objectives ?? null,
            normalization_mode: normalization_mode ?? 'adaptive',
            nsga_params: nsga_params ?? null,
            island_params: isNsga && island_params != null ? island_params : null,
            objective_weights: objective_weights ?? null,
          },
        } as OptimizationParams;
      }

      const data = await optimizationApi.retrainOptimization({
        source_execution_id: params.source_execution_id,
        checkpoint_path: params.checkpoint_path,
        additional_generations: params.additional_generations,
        config,
      });

      setExecutionId(data.execution_id);
      localStorage.setItem('last_execution_id', data.execution_id);
      addLog(`Reentrenamiento iniciado con ID: ${data.execution_id}`);

      // Canal de logs: el backend devuelve la URL WS lista.
      const wsUrl = (data as { ws_url?: string; websocket_url?: string }).ws_url
        ?? (data as { websocket_url?: string }).websocket_url;
      if (wsUrl) {
        setLogsWsUrl(wsUrl);
      } else {
        addLog('El servidor no devolvió URL de logs; el progreso llega por estado.');
      }
    } catch (error) {
      addLog(`Error: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      runningRef.current = false;
      setIsRunning(false);
    }
  }, [addLog]);

  const stopRetrain = useCallback(async () => {
    if (executionId) {
      try {
        await optimizationApi.cancelOptimization(executionId);
        addLog('Reentrenamiento detenido por el usuario');
      } catch (error) {
        addLog(`Error al detener: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    }
    runningRef.current = false;
    setIsRunning(false);
    setTerminalStatus('cancelled');
    setLogsWsUrl(null);
  }, [executionId, addLog]);

  return {
    isRunning,
    isCompleted,
    terminalStatus,
    logs,
    progress,
    stage,
    workers,
    executionId,
    startRetrain,
    stopRetrain
  };
};
