import { useState, useCallback, useRef, useEffect } from 'react';
import type { OptimizationParams } from '../services/types/optimization.types';
import { optimizationApi } from '../services/api/optimizationApi';
import { authenticatedWsUrl } from '../services/api/authenticatedWsUrl';

interface WebSocketLog {
  timestamp: string;
  level: string;
  source: string;
  type: string;
  message: string;
}

interface RetrainParams {
  checkpoint_path: string;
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
          setIsCompleted(true);
          setIsRunning(false);
        }
      }
    }

    // Agregar log a la lista
    const timestamp = new Date(log.timestamp).toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] [${log.level.toUpperCase()}] ${log.message}`]);
  }, []);
  
  const connectWebSocket = useCallback((websocketUrl: string) => {
    try {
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
        addLog('Error en conexión WebSocket');
        ws.close();
      };

      ws.onclose = () => {
      };
    } catch (error) {
      console.error('Error al conectar WebSocket:', error);
      addLog('Error al conectar WebSocket');
    }
  }, [addLog, processLog]);

  const startRetrain = useCallback(async (params: RetrainParams) => {
    try {
      setIsRunning(true);
      setIsCompleted(false);
      setProgress(0);
      setLogs([]);
      
      addLog('Iniciando reentrenamiento...');
      addLog(`Checkpoint: ${params.checkpoint_path}`);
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
      connectWebSocket(data.websocket_url);
      
    } catch (error) {
      addLog(`Error: ${error instanceof Error ? error.message : 'Error desconocido'}`);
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
    setIsRunning(false);
  }, [executionId, addLog]);

  // Limpiar WebSocket al desmontar
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);
  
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
