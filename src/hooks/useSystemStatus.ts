import { useCallback, useRef, useState } from 'react';
import { API_CONFIG, API_ENDPOINTS } from '../config/api';
import { useWebSocket } from './useWebSocket';
import { systemApi } from '../services/api/systemApi';
import type { SystemResources, SystemSnapshot } from '../services/types/system.types';

const WS_URL = `${API_CONFIG.BASE_URL.replace(/^http/, 'ws')}${API_ENDPOINTS.WS_SYSTEM}`;
/** Muestras de recursos conservadas para las sparklines (~10 min a 10s). */
const HISTORY_LIMIT = 60;

/**
 * Stream /ws/system: snapshot del servidor cada ~10s (recursos, pool de
 * workers, ejecuciones activas, monitor y config efectiva).
 *
 * `history` acumula los últimos recursos recibidos para gráficas de
 * tendencia. `saveConfig` (PUT /system/workers) devuelve la config
 * efectiva actualizada por el backend.
 */
export const useSystemStatus = () => {
  const [snapshot, setSnapshot] = useState<SystemSnapshot | null>(null);
  const [history, setHistory] = useState<SystemResources[]>([]);
  const lastUpdateRef = useRef<number>(0);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);

  const handleMessage = useCallback((raw: string) => {
    try {
      const data = JSON.parse(raw) as SystemSnapshot;
      if (data.type !== 'system') return;
      setSnapshot(data);
      setHistory((prev) => [...prev.slice(-(HISTORY_LIMIT - 1)), data.resources]);
      lastUpdateRef.current = Date.now();
      setLastUpdate(Date.now());
    } catch {
      // Mensaje no-JSON: ignorar.
    }
  }, []);

  const { connected, attempt } = useWebSocket({
    url: WS_URL,
    onMessage: handleMessage,
    reconnectMs: 5000,
  });

  const saveConfig = useCallback(
    (updates: Record<string, number | boolean | string | null>) =>
      systemApi.updateWorkerConfig(updates),
    []
  );

  return { snapshot, history, connected, attempt, lastUpdate, saveConfig };
};
