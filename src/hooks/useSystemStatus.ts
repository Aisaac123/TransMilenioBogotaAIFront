import { useCallback, useRef, useState } from 'react';
import { API_ENDPOINTS, wsUrl } from '../config/api';
import { useWebSocket } from './useWebSocket';
import { systemApi } from '../services/api/systemApi';
import type { SystemResources, SystemSnapshot, SystemWsMessage } from '../services/types/system.types';

const WS_URL = wsUrl(API_ENDPOINTS.WS_SYSTEM);
/** Muestras de recursos conservadas para las sparklines (~10 min a 10s). */
const HISTORY_LIMIT = 60;

/**
 * Stream /ws/system: snapshot del servidor cada ~4s (recursos, pool de
 * workers, ejecuciones activas, monitor y config efectiva) más pushes
 * ligeros ``{type:'pool'}`` cada ~0.5s cuando cambian los leases.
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
      const data = JSON.parse(raw) as SystemWsMessage;
      if (data.type === 'pool') {
        // Push rápido del pool (~0.5s): fusionar solo la sección pool en el
        // último snapshot; el resto (recursos/ejecuciones/config) sigue
        // llegando con el snapshot completo cada 4s.
        setSnapshot((prev) => (prev ? { ...prev, pool: data.pool } : prev));
        lastUpdateRef.current = Date.now();
        setLastUpdate(Date.now());
        return;
      }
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

  return { snapshot, setSnapshot, history, connected, attempt, lastUpdate, saveConfig };
};
