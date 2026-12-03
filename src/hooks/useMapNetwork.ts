import { useCallback, useEffect, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { mapsApi } from '../services/api/mapsApi';
import type {
  MapNetworkEdge,
  MapRoadEdge,
  MapRoadNode,
  MapStopConnection,
} from '../services/types/maps.types';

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
      const msg = err instanceof Error ? err.message : 'Error al cargar la red vial';
      setError(msg);
      // Sin esto una caída del endpoint dejaba la capa invisible y
      // silenciosa — el usuario creía que "no había red".
      notifications.show({ color: 'red', message: msg });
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
      const msg = err instanceof Error ? err.message : 'Error al cargar conexiones';
      setError(msg);
      notifications.show({ color: 'red', message: msg });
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

/** Malla vial propia del dataset: nodos y aristas viales editables.
 * Se refetchea al montar, al cambiar de dataset y con refresh() tras
 * cada mutación (crear/borrar nodo o arista). */
export const useMapRoadNetwork = (datasetId: string | null) => {
  const [nodes, setNodes] = useState<MapRoadNode[]>([]);
  const [edges, setEdges] = useState<MapRoadEdge[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!datasetId) {
      setNodes([]);
      setEdges([]);
      return;
    }
    setIsLoading(true);
    try {
      const [ns, es] = await Promise.all([
        mapsApi.listRoadNodes(datasetId),
        mapsApi.listRoadEdges(datasetId),
      ]);
      setNodes(ns);
      setEdges(es);
      setError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al cargar la malla vial';
      setError(msg);
      notifications.show({ color: 'red', message: msg });
    } finally {
      setIsLoading(false);
    }
  }, [datasetId]);

  useEffect(() => {
    const id = setTimeout(() => { void refresh(); }, 0);
    return () => clearTimeout(id);
  }, [refresh]);

  return { nodes, edges, isLoading, error, refresh };
};
