import { useCallback, useEffect, useState } from 'react';
import { mapsApi } from '../services/api/mapsApi';
import type {
  MapJob,
  MapRouteDraft,
  MapStopListItem,
  MapVirtualEdge,
  ZonesGeoJSON,
} from '../services/types/maps.types';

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
      // El backend capa limit en 20000 (422 si se pide más): paginar
      // hasta agotar el dataset en vez de truncar silenciosamente.
      const PAGE = 20000;
      const all: MapStopListItem[] = [];
      for (let offset = 0; ; offset += PAGE) {
        const page = await mapsApi.listStops(datasetId, { limit: PAGE, offset });
        all.push(...page);
        if (page.length < PAGE) break;
      }
      setStops(all);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar paradas');
    } finally {
      setIsLoading(false);
    }
  }, [datasetId]);

  /** Inserta/actualiza una parada en estado local sin refetchear las
   * ~8k+ filas (crear/borrar parada no debe recargar el mapa entero). */
  const upsertStop = useCallback((stop: MapStopListItem) => {
    setStops((prev) => {
      const idx = prev.findIndex((s) => s.id === stop.id);
      if (idx === -1) return [...prev, stop];
      const next = [...prev];
      next[idx] = stop;
      return next;
    });
  }, []);

  const removeStop = useCallback((stopId: number) => {
    setStops((prev) => prev.filter((s) => s.id !== stopId));
  }, []);

  useEffect(() => {
    const id = setTimeout(() => { void refresh(); }, 0);
    return () => clearTimeout(id);
  }, [refresh]);

  return { stops, isLoading, error, refresh, upsertStop, removeStop };
};

/** Capas auxiliares del editor (Fase 3): zonas GeoJSON, rutas draft y
 * aristas virtuales. Fetch único al montar/cambiar dataset — son datos
 * pequeños comparados con las paradas. */
export const useMapLayersData = (datasetId: string | null) => {
  const [zones, setZones] = useState<ZonesGeoJSON | null>(null);
  const [routes, setRoutes] = useState<MapRouteDraft[]>([]);
  const [virtualEdges, setVirtualEdges] = useState<MapVirtualEdge[]>([]);

  const refresh = useCallback(async () => {
    if (!datasetId) {
      setZones(null);
      setRoutes([]);
      setVirtualEdges([]);
      return;
    }
    const [z, r, ve] = await Promise.allSettled([
      mapsApi.zonesGeoJSON(datasetId),
      mapsApi.listRoutes(datasetId),
      mapsApi.listVirtualEdges(datasetId),
    ]);
    setZones(z.status === 'fulfilled' ? z.value : null);
    setRoutes(r.status === 'fulfilled' ? r.value : []);
    setVirtualEdges(ve.status === 'fulfilled' ? ve.value : []);
  }, [datasetId]);

  useEffect(() => {
    const id = setTimeout(() => { void refresh(); }, 0);
    return () => clearTimeout(id);
  }, [refresh]);

  return { zones, routes, virtualEdges, refreshLayers: refresh };
};
