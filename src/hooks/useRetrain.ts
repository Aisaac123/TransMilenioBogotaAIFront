import { useState, useCallback, useRef, useEffect } from 'react';
import type { OptimizationParams } from '../services/types/optimization.types';
import { optimizationApi } from '../services/api/optimizationApi';
import { authenticatedWsUrl } from '../services/api/authenticatedWsUrl';
import { ensureFreshToken } from '../services/api/http';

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

export const useRetrain = () => {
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
  
  const processLog = useCallback((log: WebSocketLog) => {
    // Extraer progreso del mensaje
    if (log.message.includes('[progreso]')) {
      const match = log.message.match(/\[progreso\]\s*(\d+)%/);
      if (match) {
        const progressValue = parseInt(match[1]);
        setProgress(progressValue);
        
        // Si el progreso llega a 100%, marcar como completado
        if (progressValue === 100) {
          runningRef.current = false;
          setIsCompleted(true);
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
        const status = await optimizationApi.getOptimizationStatus(id);
        setProgress(status.progress);
        if (['completed', 'failed', 'cancelled', 'canceled'].includes(status.status)) {
          stopPolling();
          runningRef.current = false;
          setIsRunning(false);
          if (status.status === 'completed') {
            setIsCompleted(true);
            addLog('Reentrenamiento completado exitosamente');
          } else {
            addLog('Reentrenamiento fallido');
          }
        }
      } catch {
        stopPolling();
        runningRef.current = false;
        setIsRunning(false);
        addLog('Error al obtener estado del reentrenamiento');
      }
    }, 2000);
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
            addLog('Reentrenamiento completado exitosamente');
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
        pollStatus(execId);
      };

      ws.onclose = () => {
        // Si el socket cae antes de completar (y no fue cierre intencional),
        // seguir por polling HTTP.
        if (runningRef.current) pollStatus(execId);
      };
    } catch (error) {
      console.error('Error al conectar WebSocket:', error);
      addLog('Error al conectar WebSocket, usando polling...');
      pollStatus(execId);
    }
  }, [addLog, processLog, pollStatus]);

  const startRetrain = useCallback(async (params: RetrainParams) => {
    try {
      setIsRunning(true);
      runningRef.current = true;
      setIsCompleted(false);
      setProgress(0);
      setLogs([]);

      addLog('Iniciando reentrenamiento...');
      addLog(`Ejecución base: ${params.source_execution_id ?? params.checkpoint_path ?? 'N/A'}`);
      addLog(`Generaciones adicionales: ${params.additional_generations}`);
      
      // El contrato v1 de retrain espera el bloque MO anidado en
      // `config.multi_objective` (no los campos planos de OptimizationParams).
      let config: OptimizationParams | undefined;
      if (params.config) {
        const { algorithm_mode, objectives, normalization_mode, nsga_params, island_params, ...rest } = params.config;
        const isNsga = algorithm_mode === 'nsga2' || algorithm_mode === 'nsga3';
        config = {
          ...rest,
          multi_objective: {
            algorithm_mode: algorithm_mode ?? 'weighted',
            objectives: objectives ?? null,
            normalization_mode: normalization_mode ?? 'adaptive',
            nsga_params: nsga_params ?? null,
            island_params: isNsga && island_params != null ? island_params : null,
          },
        } as OptimizationParams;
      }

      const data = await optimizationApi.retrainOptimization({
        checkpoint_path: params.checkpoint_path,
        additional_generations: params.additional_generations,
        config,
      });
      
      
      setExecutionId(data.execution_id);
      localStorage.setItem('last_execution_id', data.execution_id);
      addLog(`Reentrenamiento iniciado con ID: ${data.execution_id}`);
      
      // Conectar al WebSocket
      connectWebSocket(data.websocket_url, data.execution_id);
      
    } catch (error) {
      addLog(`Error: ${error instanceof Error ? error.message : 'Error desconocido'}`);
      runningRef.current = false;
      setIsRunning(false);
    }
  }, [addLog, connectWebSocket]);

  const stopRetrain = useCallback(async () => {
    // Cerrar WebSocket si está conectado
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    if (executionId) {
      try {
        await optimizationApi.cancelOptimization(executionId);
        addLog('Reentrenamiento detenido por el usuario');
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
    isRunning,
    isCompleted,
    logs,
    progress,
    executionId,
    startRetrain,
    stopRetrain
  };
};
