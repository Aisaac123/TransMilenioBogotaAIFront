import { useCallback, useEffect, useState } from 'react';
import { mapsApi } from '../services/api/mapsApi';
import type {
  MapDataset,
  MapDatasetCreate,
  MapDatasetDetail,
  MapDatasetPatch,
} from '../services/types/maps.types';

/** Estado del listado de datasets del editor de mapas. */
export const useMapDatasets = () => {
  const [datasets, setDatasets] = useState<MapDataset[]>([]);
  const [activeDataset, setActiveDataset] = useState<MapDatasetDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, active] = await Promise.all([
        mapsApi.listDatasets(),
        // El activo es opcional: si no hay ninguno, la lista igual carga.
        mapsApi.getActiveDataset().catch(() => null),
      ]);
      setDatasets(list);
      setActiveDataset(active);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar datasets');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => { void load(); }, 0);
    return () => clearTimeout(id);
  }, [load]);

  const refresh = useCallback(() => {
    setIsLoading(true);
    void load();
  }, [load]);

  const create = useCallback(async (payload: MapDatasetCreate) => {
    const created = await mapsApi.createDataset(payload);
    await load();
    return created;
  }, [load]);

  const patch = useCallback(async (id: string, payload: MapDatasetPatch) => {
    const updated = await mapsApi.patchDataset(id, payload);
    await load();
    return updated;
  }, [load]);

  const remove = useCallback(async (id: string) => {
    await mapsApi.deleteDataset(id);
    await load();
  }, [load]);

  const duplicate = useCallback(async (id: string, name: string) => {
    const copy = await mapsApi.duplicateDataset(id, name);
    await load();
    return copy;
  }, [load]);

  const activate = useCallback(async (id: string) => {
    await mapsApi.activateDataset(id);
    await load();
  }, [load]);

  const archive = useCallback(async (id: string) => {
    await mapsApi.archiveDataset(id);
    await load();
  }, [load]);

  return {
    datasets,
    activeDataset,
    isLoading,
    error,
    refresh,
    create,
    patch,
    remove,
    duplicate,
    activate,
    archive,
  };
};
