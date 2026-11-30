import { useState, useCallback, useRef } from 'react';
import type { OptimizationParams, OptimizationStatus } from '../services/types/optimization.types';
import { optimizationApi } from '../services/api/optimizationApi';
import { API_CONFIG, API_ENDPOINTS } from '../config/api';
import { useWebSocket } from './useWebSocket';
import { defaultOptimizationParams } from '../config/defaultOptimizationParams';

interface WebSocketLog {
  timestamp: string;
  level: string;
  source: string;
  type: string;
  message: string;
}

const TERMINAL_STATUSES = ['completed', 'failed', 'cancelled', 'canceled'];
const MAX_LOG_LINES = 2000;

const wsBase = () => API_CONFIG.BASE_URL.replace(/^http/, 'ws');

export const useOptimization = () => {
  const [params, setParams] = useState<OptimizationParams>(defaultOptimizationParams);
  const [isRunning, setIsRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  // Estado terminal real reportado por el backend (completed/failed/cancelled).
  // Distingue "detenida"/"fallida" de "pendiente" en la UI.
  const [terminalStatus, setTerminalStatus] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [executionId, setExecutionId] = useState<string | null>(null);
  const [logsWsUrl, setLogsWsUrl] = useState<string | null>(null);
  const runningRef = useRef(false);
  const lastGenerationRef = useRef<number | null>(null);

  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev.slice(-(MAX_LOG_LINES - 1)), `[${timestamp}] ${message}`]);
  }, []);

  const updateParams = useCallback((newParams: Partial<OptimizationParams>) => {
    setParams(prev => ({ ...prev, ...newParams }));
  }, []);

  const finishIfTerminal = useCallback((statusValue: string) => {
    if (!TERMINAL_STATUSES.includes(statusValue)) return false;
    runningRef.current = false;
    setIsRunning(false);
    setTerminalStatus(statusValue);
    if (statusValue === 'completed') {
      setIsCompleted(true);
      addLog('Optimización completada exitosamente');
    } else {
      addLog(`Optimización finalizada: ${statusValue}`);
    }
    return true;
  }, [addLog]);

  const processLog = useCallback((log: WebSocketLog) => {
    // Extraer progreso del mensaje
    if (log.message.includes('[progreso]')) {
      const match = log.message.match(/\[progreso\]\s*(\d+)%/);
      if (match) {
        const progressValue = parseInt(match[1]);
        setProgress(progressValue);

        if (progressValue === 100) {
          setIsCompleted(true);
          runningRef.current = false;
          setIsRunning(false);
        }
      }
    }

    const timestamp = new Date(log.timestamp).toLocaleTimeString();
    setLogs(prev => [...prev.slice(-(MAX_LOG_LINES - 1)), `[${timestamp}] [${log.level.toUpperCase()}] ${log.message}`]);
  }, []);

  // Canal 1: logs en vivo (WS /ws/logs/{id} — lo provee el backend en el start).
  const handleLogsMessage = useCallback((raw: string) => {
    try {
      const log = JSON.parse(raw) as WebSocketLog;
      processLog(log);

      if (log.message.includes('100%') && log.message.includes('completada')) {
        runningRef.current = false;
        setIsRunning(false);
        setIsCompleted(true);
        addLog('Optimización completada exitosamente');
      }
    } catch (error) {
      console.error('Error al procesar mensaje WebSocket:', error);
    }
  }, [processLog, addLog]);

  useWebSocket({
    url: logsWsUrl,
    enabled: isRunning && !!logsWsUrl,
    onMessage: handleLogsMessage,
    onOpen: () => addLog('Conectado al streaming de logs en tiempo real'),
  });

  // Canal 2: estado/progreso (WS /ws/status/{id} — reemplaza el polling REST).
  const statusWsUrl = executionId
    ? `${wsBase()}${API_ENDPOINTS.WS_STATUS(executionId)}`
    : null;

  const handleStatusMessage = useCallback((raw: string) => {
    try {
      const status = JSON.parse(raw) as OptimizationStatus & { type?: string };
      if (status.type !== 'status' || !status.execution_id) return;
      if (typeof status.progress === 'number') setProgress(status.progress);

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

  const startOptimization = useCallback(async () => {
    try {
      setIsRunning(true);
      runningRef.current = true;
      setIsCompleted(false);
      setTerminalStatus(null);
      setProgress(0);
      setLogs([]);
      setExecutionId(null);
      setLogsWsUrl(null);
      lastGenerationRef.current = null;
      addLog('Iniciando optimización...');
      addLog(`Parámetros operativos: ${JSON.stringify(params.operational).substring(0, 50)}...`);
      addLog(`Parámetros AG: población=${params.parameters.population_size}, generaciones=${params.parameters.generations}`);

      const response = await optimizationApi.startOptimizationV2(params);

      // Advertencias del backend (correlación, reference points, workers).
      for (const warning of response.warnings ?? []) {
        addLog(`Advertencia: ${warning}`);
      }

      setExecutionId(response.execution_id);
      localStorage.setItem('last_execution_id', response.execution_id);
      addLog(`Optimización iniciada con ID: ${response.execution_id}`);

      // Canal de logs: el backend devuelve la URL WS lista (v2: ws_url).
      const wsUrl = (response as { ws_url?: string; websocket_url?: string }).ws_url
        ?? (response as { websocket_url?: string }).websocket_url;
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
  }, [params, addLog]);

  const stopOptimization = useCallback(async () => {
    if (executionId) {
      try {
        await optimizationApi.cancelOptimization(executionId);
        addLog('Optimización detenida por el usuario');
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
    params,
    isRunning,
    isCompleted,
    terminalStatus,
    logs,
    progress,
    executionId,
    updateParams,
    startOptimization,
    stopOptimization
  };
};
