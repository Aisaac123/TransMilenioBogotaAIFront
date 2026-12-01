import { useCallback, useState } from 'react';
import { API_CONFIG, API_ENDPOINTS } from '../config/api';
import { useWebSocket } from './useWebSocket';
import type { OptimizationStatus } from '../services/types/optimization.types';

interface StatusMessage extends OptimizationStatus {
  type?: string;
}

const wsBase = () => API_CONFIG.BASE_URL.replace(/^http/, 'ws');

/**
 * Estado/progreso en vivo de UNA ejecución vía WS `/ws/status/{id}`.
 * El backend envía el snapshot inicial y luego solo en cambios; se cierra
 * solo al llegar a estado terminal. `status` queda en el último valor
 * recibido (sirve también para ver el estado final de una ejecución que
 * ya terminó mientras se miraba).
 */
export const useExecutionLiveStatus = (executionId: string | null, enabled = true) => {
  const [status, setStatus] = useState<OptimizationStatus | null>(null);

  const wsUrl = executionId && enabled
    ? `${wsBase()}${API_ENDPOINTS.WS_STATUS(executionId)}`
    : null;

  const handleMessage = useCallback((raw: string) => {
    try {
      const message = JSON.parse(raw) as StatusMessage;
      if (message.type === 'status' && message.execution_id) {
        setStatus(message);
      }
    } catch {
      // Mensaje no-JSON: ignorar.
    }
  }, []);

  const { connected } = useWebSocket({
    url: wsUrl,
    enabled: enabled && !!executionId,
    onMessage: handleMessage,
  });

  return { status, connected };
};
