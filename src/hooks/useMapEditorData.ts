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

  // Polling suave mientras haya jobs activos: el panel de tareas y los
  // refrescos post-job (recompute) dependen de ver el estado terminal.
  const hasActiveJob = jobs.some(
    (j) => j.status === 'pending' || j.status === 'running'
  );
  useEffect(() => {
    if (!hasActiveJob) return;
    const id = setInterval(() => { void refresh(); }, 4000);
    return () => clearInterval(id);
  }, [hasActiveJob, refresh]);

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
 * aristas virtuales. Cada entidad tiene su propio refresh — un cambio
 * puntual (guardar ruta, quitar arista) NO debe refetchear el GeoJSON
 * de zonas, que es lo que hacía "parpadear" el mapa entero. */
export const useMapLayersData = (datasetId: string | null) => {
  const [zones, setZones] = useState<ZonesGeoJSON | null>(null);
  const [routes, setRoutes] = useState<MapRouteDraft[]>([]);
  const [virtualEdges, setVirtualEdges] = useState<MapVirtualEdge[]>([]);

  const refreshZones = useCallback(async () => {
    if (!datasetId) {
      setZones(null);
      return;
    }
    try {
      setZones(await mapsApi.zonesGeoJSON(datasetId));
    } catch {
      setZones(null);
    }
  }, [datasetId]);

  const refreshRoutes = useCallback(async () => {
    if (!datasetId) {
      setRoutes([]);
      return;
    }
    try {
      setRoutes(await mapsApi.listRoutes(datasetId));
    } catch {
      setRoutes([]);
    }
  }, [datasetId]);

  const refreshVirtualEdges = useCallback(async () => {
    if (!datasetId) {
      setVirtualEdges([]);
      return;
    }
    try {
      setVirtualEdges(await mapsApi.listVirtualEdges(datasetId));
    } catch {
      setVirtualEdges([]);
    }
  }, [datasetId]);

  /** Refresh completo — solo para imports/jobs donde cambian varias
   * entidades a la vez. Las mutaciones puntuales usan upsert/remove. */
  const refreshLayers = useCallback(() => {
    void refreshZones();
    void refreshRoutes();
    void refreshVirtualEdges();
  }, [refreshZones, refreshRoutes, refreshVirtualEdges]);

  const upsertRoute = useCallback((route: MapRouteDraft) => {
    setRoutes((prev) => {
      const idx = prev.findIndex((r) => r.id === route.id);
      if (idx === -1) return [...prev, route];
      const next = [...prev];
      next[idx] = route;
      return next;
    });
  }, []);

  const removeRoute = useCallback((routeId: number) => {
    setRoutes((prev) => prev.filter((r) => r.id !== routeId));
  }, []);

  const removeVirtualEdge = useCallback((edgeId: number) => {
    setVirtualEdges((prev) => prev.filter((e) => e.id !== edgeId));
  }, []);

  useEffect(() => {
    const id = setTimeout(refreshLayers, 0);
    return () => clearTimeout(id);
  }, [refreshLayers]);

  return {
    zones,
    routes,
    virtualEdges,
    refreshLayers,
    refreshZones,
    refreshRoutes,
    refreshVirtualEdges,
    upsertRoute,
    removeRoute,
    removeVirtualEdge,
  };
};
