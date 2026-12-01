import { useCallback, useState } from 'react';
import { API_CONFIG, API_ENDPOINTS } from '../config/api';
import { useWebSocket } from './useWebSocket';

interface WsLog {
  timestamp: string;
  level: string;
  source: string;
  type: string;
  message: string;
}

const MAX_LOGS = 2000;
const RECONNECT_MS = 3000;

const wsBase = () => API_CONFIG.BASE_URL.replace(/^http/, 'ws');

/**
 * Stream WS de logs de una ejecución (`/ws/logs/{id}`). Solo hay stream
 * mientras el proceso del AG vive: en `pending` o ya terminal el backend
 * cierra el socket (code 1000) y `logs` queda con lo último recibido.
 */
export const useExecutionLogs = (executionId: string | null, enabled = true) => {
  const [logs, setLogs] = useState<string[]>([]);
  // Reset derivado en render: al cambiar de ejecución se limpia el
  // historial; los reintentos del WS lo conservan.
  const streamKey = enabled ? executionId : null;
  const [prevStreamKey, setPrevStreamKey] = useState<string | null>(null);
  if (streamKey !== prevStreamKey) {
    setPrevStreamKey(streamKey);
    if (streamKey) setLogs([]);
  }

  const pushLog = useCallback((line: string) => {
    setLogs((prev) => [...prev.slice(-(MAX_LOGS - 1)), line]);
  }, []);

  const handleMessage = useCallback((raw: string) => {
    try {
      const log = JSON.parse(raw) as WsLog;
      const time = new Date(log.timestamp).toLocaleTimeString();
      pushLog(`[${time}] [${(log.level || '').toUpperCase()}] ${log.message}`);
    } catch {
      pushLog(String(raw));
    }
  }, [pushLog]);

  const wsUrl = executionId && enabled
    ? `${wsBase()}${API_ENDPOINTS.WS_LOGS(executionId)}`
    : null;

  const { connected, attempt, reconnect } = useWebSocket({
    url: wsUrl,
    enabled: enabled && !!executionId,
    onMessage: handleMessage,
    reconnectMs: RECONNECT_MS,
  });

  return { logs, connected, attempt, reconnect };
};
