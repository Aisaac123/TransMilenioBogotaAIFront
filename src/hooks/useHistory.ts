import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExecutionSummary } from '../services/types/history.types';
import { historyApi } from '../services/api/historyApi';

const ACTIVE_STATUSES = new Set(['pending', 'running']);
const POLL_MS = 3000;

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
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await historyApi.getHistory(params);
      setHistory(data.executions);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading history');
    } finally {
      setIsLoading(false);
    }
  }, [params]);

  useEffect(() => {
    // Diferido un tick: el setState inicial no corre en el cuerpo del efecto.
    const id = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  // Refresco en vivo mientras haya ejecuciones en cola o corriendo.
  useEffect(() => {
    const hasActive = history.some((e) => ACTIVE_STATUSES.has(e.status));
    if (!hasActive) {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
      return;
    }
    if (pollRef.current) return;
    pollRef.current = setInterval(() => { void load(); }, POLL_MS);
    return () => {
      if (pollRef.current) {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [history, load]);

  return { history, isLoading, error, refresh: () => load() };
};
