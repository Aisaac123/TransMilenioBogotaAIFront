import { useCallback, useEffect, useState } from 'react';
import { mapsApi } from '../services/api/mapsApi';
import type { MapJob, MapJobStatus } from '../services/types/maps.types';

const POLL_MS = 2000;
const TERMINAL: ReadonlySet<MapJobStatus> = new Set([
  'completed',
  'failed',
  'cancelled',
]);

/** Polling REST del job cada ~2s mientras esté activo (§6). */
export const useMapJob = (jobId: string | null) => {
  const [job, setJob] = useState<MapJob | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const clearTimer = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };

    if (!jobId) {
      timer = setTimeout(() => {
        setJob(null);
        setError(null);
      }, 0);
      return () => {
        stopped = true;
        clearTimer();
      };
    }

    const tick = async () => {
      try {
        const next = await mapsApi.getJob(jobId);
        if (stopped) return;
        setJob(next);
        setError(null);
        if (!TERMINAL.has(next.status)) {
          timer = setTimeout(() => { void tick(); }, POLL_MS);
        }
      } catch (err) {
        if (stopped) return;
        setError(err instanceof Error ? err.message : 'Error al consultar el job');
        timer = setTimeout(() => { void tick(); }, POLL_MS * 2);
      }
    };

    timer = setTimeout(() => { void tick(); }, 0);
    return () => {
      stopped = true;
      clearTimer();
    };
  }, [jobId]);

  const refresh = useCallback(async () => {
    if (!jobId) return;
    try {
      setJob(await mapsApi.getJob(jobId));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al consultar el job');
    }
  }, [jobId]);

  const cancel = useCallback(async () => {
    if (!jobId) return;
    await mapsApi.cancelJob(jobId);
    await refresh();
  }, [jobId, refresh]);

  return { job, error, refresh, cancel };
};
