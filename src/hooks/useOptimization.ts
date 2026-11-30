import { useState, useCallback, useRef, useEffect } from 'react';
import type { OptimizationParams, OptimizationStatus } from '../services/types/optimization.types';
import { optimizationApi } from '../services/api/optimizationApi';
import { authenticatedWsUrl } from '../services/api/authenticatedWsUrl';
import { ensureFreshToken } from '../services/api/http';
import { defaultOptimizationParams } from '../config/defaultOptimizationParams';

interface WebSocketLog {
  timestamp: string;
  level: string;
  source: string;
  type: string;
  message: string;
}

export const useOptimization = () => {
  const [params, setParams] = useState<OptimizationParams>(defaultOptimizationParams);
  const [isRunning, setIsRunning] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [executionId, setExecutionId] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const runningRef = useRef(false);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  
  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  }, []);
  
  const updateParams = useCallback((newParams: Partial<OptimizationParams>) => {
    setParams(prev => ({ ...prev, ...newParams }));
  }, []);

  const processLog = useCallback((log: WebSocketLog) => {
    // Extraer progreso del mensaje
    if (log.message.includes('[progreso]')) {
      const match = log.message.match(/\[progreso\]\s*(\d+)%/);
      if (match) {
        const progressValue = parseInt(match[1]);
        setProgress(progressValue);
        
        // Si el progreso llega a 100%, marcar como completado
        if (progressValue === 100) {
          setIsCompleted(true);
          runningRef.current = false;
          setIsRunning(false);
        }
      }
    }

    // Agregar log a la lista
    const timestamp = new Date(log.timestamp).toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] [${log.level.toUpperCase()}] ${log.message}`]);
  }, []);
  
  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  }, []);

  const pollStatus = useCallback((id: string) => {
    // Un solo intervalo activo: onerror y onclose del WS pueden disparar
    // pollStatus en la misma caída.
    stopPolling();
    pollIntervalRef.current = setInterval(async () => {
      try {
        const status: OptimizationStatus = await optimizationApi.getOptimizationStatus(id);
        setProgress(status.progress);

        if (status.current_generation && status.total_generations) {
          addLog(`Generación ${status.current_generation}/${status.total_generations} - Mejor fitness: ${status.best_fitness?.toFixed(4) || 'N/A'}`);
        }

        if (['completed', 'failed', 'cancelled', 'canceled'].includes(status.status)) {
          stopPolling();
          runningRef.current = false;
          setIsRunning(false);

          if (status.status === 'completed') {
            setIsCompleted(true);
            addLog('Optimización completada exitosamente');
          } else {
            addLog('Optimización fallida');
          }
        }
      } catch (error) {
        addLog(`Error al obtener estado: ${error instanceof Error ? error.message : 'Error desconocido'}`);
        stopPolling();
        runningRef.current = false;
        setIsRunning(false);
      }
    }, 1000);
  }, [addLog, stopPolling]);

  const connectWebSocket = useCallback(async (websocketUrl: string, execId: string) => {
    try {
      // El WS autentica por ?token= en el handshake: asegurar token fresco.
      await ensureFreshToken().catch(() => {});
      const ws = new WebSocket(authenticatedWsUrl(websocketUrl));
      wsRef.current = ws;

      ws.onopen = () => {
        addLog('Conectado al streaming de logs en tiempo real');
      };

      ws.onmessage = (event) => {
        try {
          const log: WebSocketLog = JSON.parse(event.data);
          processLog(log);

          // Verificar si la optimización se completó
          if (log.message.includes('100%') && log.message.includes('completada')) {
            runningRef.current = false;
            setIsRunning(false);
            setIsCompleted(true);
            addLog('Optimización completada exitosamente');
            ws.close();
          }
        } catch (error) {
          console.error('Error al procesar mensaje WebSocket:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        addLog('Error en conexión WebSocket, cambiando a polling...');
        ws.close();
        // Fallback a polling
        pollStatus(execId);
      };

      ws.onclose = () => {
        if (runningRef.current) {
          addLog('Conexión WebSocket cerrada, cambiando a polling...');
          pollStatus(execId);
        }
      };
    } catch (error) {
      console.error('Error al conectar WebSocket:', error);
      addLog('Error al conectar WebSocket, usando polling...');
      pollStatus(execId);
    }
  }, [addLog, processLog, pollStatus]);

  const startOptimization = useCallback(async () => {
    try {
      setIsRunning(true);
      runningRef.current = true;
      setIsCompleted(false);
      setProgress(0);
      setLogs([]);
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
      
      // Conectar al WebSocket si se proporciona URL (v2: ws_url; v1: websocket_url)
      const wsUrl = (response as { ws_url?: string; websocket_url?: string }).ws_url
        ?? (response as { websocket_url?: string }).websocket_url;
      if (wsUrl) {
        connectWebSocket(wsUrl, response.execution_id);
      } else {
        // Fallback a polling si no hay WebSocket
        pollStatus(response.execution_id);
      }
      
    } catch (error) {
      addLog(`Error: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      runningRef.current = false;
      setIsRunning(false);
    }
  }, [params, addLog, connectWebSocket, pollStatus]);

  const stopOptimization = useCallback(async () => {
    // Cerrar WebSocket si está conectado
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    if (executionId) {
      try {
        await optimizationApi.cancelOptimization(executionId);
        addLog('Optimización detenida por el usuario');
      } catch (error) {
        addLog(`Error al detener: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      }
    }
    runningRef.current = false;
    stopPolling();
    setIsRunning(false);
  }, [executionId, addLog, stopPolling]);

  // Limpiar WebSocket y polling al desmontar
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      stopPolling();
    };
  }, [stopPolling]);
  
  return {
    params,
    isRunning,
    isCompleted,
    logs,
    progress,
    executionId,
    updateParams,
    startOptimization,
    stopOptimization
  };
};
