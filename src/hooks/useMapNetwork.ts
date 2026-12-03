import { useCallback, useEffect, useState } from 'react';
import { mapsApi } from '../services/api/mapsApi';
import type { MapNetworkEdge, MapStopConnection } from '../services/types/maps.types';

/** Aristas de la red vial del grafo GA — global, una sola vez por sesión
 * (el grafo es el mismo para todos los datasets). */
export const useNetworkEdges = () => {
  const [edges, setEdges] = useState<MapNetworkEdge[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      setEdges(await mapsApi.networkEdges());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar la red vial');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => { void refresh(); }, 0);
    return () => clearTimeout(id);
  }, [refresh]);

  return { edges, isLoading, error, refresh };
};

/** Conexión parada→nodo de red por dataset. Se refetchea solo al montar
 * o con refresh() explícito — crear/borrar aristas virtuales NO la
 * invalida (las conexiones son parada↔grafo, no virtual↔virtual). */
export const useMapConnections = (datasetId: string | null) => {
  const [connections, setConnections] = useState<MapStopConnection[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!datasetId) {
      setConnections([]);
      return;
    }
    setIsLoading(true);
    try {
      setConnections(await mapsApi.listConnections(datasetId));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar conexiones');
    } finally {
      setIsLoading(false);
    }
  }, [datasetId]);

  useEffect(() => {
    const id = setTimeout(() => { void refresh(); }, 0);
    return () => clearTimeout(id);
  }, [refresh]);

  return { connections, isLoading, error, refresh };
};
