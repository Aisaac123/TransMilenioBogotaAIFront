import { useCallback, useEffect, useState } from 'react';
import { mapsApi } from '../services/api/mapsApi';
import type { MapJob, MapStopListItem } from '../services/types/maps.types';

/** Jobs recientes del dataset + refresh manual tras encolar uno nuevo. */
export const useMapJobs = (datasetId: string | null) => {
  const [jobs, setJobs] = useState<MapJob[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!datasetId) {
      setJobs([]);
      return;
    }
    setIsLoading(true);
    try {
      setJobs(await mapsApi.listJobs(datasetId));
    } catch {
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  }, [datasetId]);

  useEffect(() => {
    const id = setTimeout(() => { void refresh(); }, 0);
    return () => clearTimeout(id);
  }, [refresh]);

  return { jobs, isLoading, refresh };
};

/** Paradas del dataset para el canvas (límite alto: el editor trabaja
 * sobre el dataset completo, no páginas). */
export const useMapStops = (datasetId: string | null) => {
  const [stops, setStops] = useState<MapStopListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!datasetId) {
      setStops([]);
      return;
    }
    setIsLoading(true);
    try {
      setStops(await mapsApi.listStops(datasetId, { limit: 50000 }));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar paradas');
    } finally {
      setIsLoading(false);
    }
  }, [datasetId]);

  useEffect(() => {
    const id = setTimeout(() => { void refresh(); }, 0);
    return () => clearTimeout(id);
  }, [refresh]);

  return { stops, isLoading, error, refresh };
};
