import { useCallback, useState } from 'react';
import { API_CONFIG, API_ENDPOINTS } from '../config/api';
import { useWebSocket } from './useWebSocket';
import { systemApi } from '../services/api/systemApi';
import type { SystemSnapshot } from '../services/types/system.types';

const WS_URL = `${API_CONFIG.BASE_URL.replace(/^http/, 'ws')}${API_ENDPOINTS.WS_SYSTEM}`;

/**
 * Stream /ws/system: snapshot del servidor cada ~10s (recursos, pool de
 * workers, ejecuciones activas, monitor y config efectiva).
 *
 * También expone `saveConfig` (PUT /system/workers) que devuelve la config
 * efectiva actualizada por el backend.
 */
export const useSystemStatus = () => {
  const [snapshot, setSnapshot] = useState<SystemSnapshot | null>(null);

  const handleMessage = useCallback((raw: string) => {
    try {
      const data = JSON.parse(raw) as SystemSnapshot;
      if (data.type !== 'system') return;
      setSnapshot(data);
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

  return { snapshot, connected, attempt, saveConfig };
};
