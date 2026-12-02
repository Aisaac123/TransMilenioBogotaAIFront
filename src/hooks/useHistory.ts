import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ExecutionSummary } from '../services/types/history.types';
import { historyApi } from '../services/api/historyApi';
import { API_CONFIG, API_ENDPOINTS } from '../config/api';
import { useWebSocket } from './useWebSocket';

interface WsExecutionUpdate extends Partial<ExecutionSummary> {
  type?: string;
  execution_id?: string;
}

export const useHistory = (params?: {
  status?: string;
  mode?: string;
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
}) => {
  const [history, setHistory] = useState<ExecutionSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // La lista inicial viene de REST; los cambios llegan por WS.
  const wsUrl = `${API_CONFIG.BASE_URL.replace(/^http/, 'ws')}${API_ENDPOINTS.WS_EXECUTIONS}`;

  // F-07: la dependencia es el CONTENIDO de params, no su identidad — un
  // caller que pase un objeto inline creaba una referencia nueva por render
  // y esto re-fetcheaba en loop. Serializar es estable para el mismo
  // contenido sin exigir useMemo al caller.
  const paramsKey = JSON.stringify(params ?? null);
  const stableParams = useMemo(
    () => JSON.parse(paramsKey) as typeof params,
    [paramsKey],
  );

  const load = useCallback(async () => {
    try {
      const data = await historyApi.getHistory(stableParams);
      setHistory(data.executions);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar el historial');
    } finally {
      setIsLoading(false);
    }
  }, [stableParams]);

  useEffect(() => {
    // Diferido un tick: el setState inicial no corre en el cuerpo del efecto.
    const id = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const handleWsMessage = useCallback((raw: string) => {
    try {
      const update = JSON.parse(raw) as WsExecutionUpdate;
      if (update.type !== 'execution' || !update.execution_id) return;
      setHistory((prev) => {
        const idx = prev.findIndex((e) => e.execution_id === update.execution_id);
        const merged: ExecutionSummary = {
          ...(idx >= 0 ? prev[idx] : ({} as ExecutionSummary)),
          ...update,
        } as ExecutionSummary;
        if (idx < 0) {
          // Ejecución activa que no estaba en la página cargada: recargar
          // para respetar filtros/orden/paginación del REST.
          void load();
          return prev;
        }
        const next = [...prev];
        next[idx] = merged;
        return next;
      });
    } catch {
      // Mensaje no-JSON del WS: ignorar (el canal solo emite resúmenes).
    }
  }, [load]);

  // Stream único por usuario: estado/progreso/fitness de ejecuciones
  // activas y aviso de transición a estado terminal. Sin polling.
  useWebSocket({ url: wsUrl, onMessage: handleWsMessage });

  return { history, isLoading, error, refresh: () => load() };
};
