import { useCallback, useEffect, useState } from 'react';
import { mapsApi } from '../services/api/mapsApi';
import type { MapDatasetDetail } from '../services/types/maps.types';

/** Dataset único para el editor (por id de ruta). */
export const useMapDataset = (datasetId: string | null) => {
  const [dataset, setDataset] = useState<MapDatasetDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!datasetId) {
      setDataset(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      setDataset(await mapsApi.getDataset(datasetId));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar el dataset');
      setDataset(null);
    } finally {
      setIsLoading(false);
    }
  }, [datasetId]);

  useEffect(() => {
    const id = setTimeout(() => { void refresh(); }, 0);
    return () => clearTimeout(id);
  }, [refresh]);

  return { dataset, isLoading, error, refresh };
};
