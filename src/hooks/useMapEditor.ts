import { useCallback, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { mapsApi } from '../services/api/mapsApi';
import type {
  GeoPointRef,
  HeatmapConfig,
  MapDistanceResult,
  MapStopListItem,
} from '../services/types/maps.types';

export const DEFAULT_HEATMAP_CONFIG: HeatmapConfig = {
  variable: 'density', // arranca visible aunque la demanda sea 0
  mode: 'grid', // §17.5.38: grid es el default recomendado (perf + visual)
  aggregation: 'sum',
  cellMeters: 500,
  radius: 45,
  blur: 25,
  opacity: 0.8,
  gradient: 'inferno',
  normalize: 'sqrt',
};

/** Distancia bajo demanda (§9.1: useMapDistance). */
export const useMapDistance = (datasetId: string | null) => {
  const [result, setResult] = useState<MapDistanceResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const compute = useCallback(
    async (origin: GeoPointRef, destination: GeoPointRef) => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await mapsApi.distance(origin, destination, datasetId ?? undefined);
        setResult(res);
        return res;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error al calcular distancia');
        setResult(null);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [datasetId]
  );

  const clear = useCallback(() => setResult(null), []);

  return { result, isLoading, error, compute, clear };
};

export type MapTool = 'pan' | 'add' | 'connect' | 'delete' | 'route' | 'road';

export interface ConnectionLine {
  a: [number, number];
  b: [number, number];
  label: string;
  /** Recorrido real por la red (path_coords del backend); si falta,
   * la capa dibuja la recta a↔b. */
  path?: [number, number][];
}

/** Último par origen→destino medido — permite "guardar como arista
 * virtual" desde el panel de conexión. */
export interface ConnectionPair {
  aKey: string;
  bKey: string;
  networkKm: number | null;
}

/** Secuencia en edición de DrawRouteTool (§9.2): clicks de paradas en
 * orden; al guardar → POST /routes con esos stop_keys. */
export interface RouteDraft {
  stopKeys: string[];
  coords: [number, number][];
}

const MAX_ROUTE_STOPS = 100;

/**
 * Estado del editor: herramienta activa, heatmap, conexión stop↔stop.
 * Los handlers de mapa llaman aquí; la página solo renderiza.
 */
export const useMapEditor = (datasetId: string | null) => {
  const [tool, setTool] = useState<MapTool>('pan');
  const [heatmap, setHeatmap] = useState<HeatmapConfig>(DEFAULT_HEATMAP_CONFIG);
  const [heatmapOn, setHeatmapOn] = useState(false);
  const [connection, setConnection] = useState<ConnectionLine | null>(null);
  const [connectFirst, setConnectFirst] = useState<MapStopListItem | null>(null);
  const [connectionPair, setConnectionPair] = useState<ConnectionPair | null>(null);
  const [routeDraft, setRouteDraft] = useState<RouteDraft | null>(null);
  const distance = useMapDistance(datasetId);
  // compute/clear son useCallback estables — depender del objeto
  // `distance` (nuevo cada render) haría inestables todos los handlers
  // y rompería el memo de las capas del mapa.
  const computeDistance = distance.compute;
  const clearDistance = distance.clear;

  const resetConnection = useCallback(() => {
    setConnectFirst(null);
    setConnection(null);
    setConnectionPair(null);
    clearDistance();
  }, [clearDistance]);

  const selectTool = useCallback(
    (next: MapTool) => {
      setTool(next);
      if (next !== 'connect') resetConnection();
      if (next !== 'route') setRouteDraft(null);
    },
    [resetConnection]
  );

  /** Click en una parada según la herramienta activa. */
  const handleStopClick = useCallback(
    async (stop: MapStopListItem, actions: {
      onSelect: (stop: MapStopListItem | null) => void;
      onDelete: (stop: MapStopListItem) => Promise<void> | void;
    }) => {
      if (tool === 'connect') {
        if (!connectFirst) {
          setConnectFirst(stop);
          return;
        }
        if (connectFirst.id === stop.id) {
          setConnectFirst(null);
          return;
        }
        const res = await computeDistance(
          { stop_key: connectFirst.stop_key },
          { stop_key: stop.stop_key }
        );
        if (res) {
          const label =
            res.network_km !== null
              ? `${res.network_km.toFixed(2)} km red · ${res.straight_km?.toFixed(2) ?? '?'} km recta`
              : 'sin camino en la red';
          setConnection({
            a: [connectFirst.lat, connectFirst.lon],
            b: [stop.lat, stop.lon],
            label,
            path: res.path_coords ?? undefined,
          });
          setConnectionPair({
            aKey: connectFirst.stop_key,
            bKey: stop.stop_key,
            networkKm: res.network_km,
          });
        }
        setConnectFirst(null);
        return;
      }
      if (tool === 'delete') {
        await actions.onDelete(stop);
        return;
      }
      if (tool === 'route') {
        // DrawRouteTool: acumula la secuencia; click repetido deshace el
        // último tramo (undo simple), no duplica la parada.
        setRouteDraft((draft) => {
          const current = draft ?? { stopKeys: [], coords: [] };
          const idx = current.stopKeys.lastIndexOf(stop.stop_key);
          if (idx === current.stopKeys.length - 1 && idx >= 0) {
            return {
              stopKeys: current.stopKeys.slice(0, -1),
              coords: current.coords.slice(0, -1),
            };
          }
          if (current.stopKeys.length >= MAX_ROUTE_STOPS) return current;
          return {
            stopKeys: [...current.stopKeys, stop.stop_key],
            coords: [...current.coords, [stop.lat, stop.lon] as [number, number]],
          };
        });
        return;
      }
      // pan / add: seleccionar para inspección.
      actions.onSelect(stop);
    },
    [tool, connectFirst, computeDistance]
  );

  /** Click en el mapa (añadir parada con snap-to-edge). */
  const handleMapClick = useCallback(
    async (lat: number, lon: number, actions: {
      createStop: (payload: { name: string; lat: number; lon: number }) => Promise<MapStopListItem | unknown>;
      onCreated: (stop: MapStopListItem | null) => void;
    }) => {
      if (tool !== 'add' || !datasetId) return;
      let finalLat = lat;
      let finalLon = lon;
      try {
        const snapped = await mapsApi.snapToEdge(datasetId, lat, lon);
        // Snap solo si el punto está razonablemente cerca de la red:
        // snap_to_edge siempre devuelve la arista más cercana aunque
        // esté a kilómetros — sin este umbral la malla vial "limita"
        // dónde se pueden crear paradas.
        if (snapped.snapped && snapped.dist_to_edge_m <= 200) {
          finalLat = snapped.lat;
          finalLon = snapped.lon;
        }
      } catch {
        // Snap es best-effort: si el grafo no responde se crea con coords crudas.
      }
      try {
        const created = (await actions.createStop({
          name: 'Nueva parada',
          lat: finalLat,
          lon: finalLon,
        })) as MapStopListItem;
        actions.onCreated(created ?? null);
      } catch (err) {
        // Sin este catch el rechazo quedaba silencioso (void promise).
        notifications.show({
          color: 'red',
          message: err instanceof Error ? err.message : 'Error al crear la parada',
        });
      }
    },
    [tool, datasetId]
  );

  /** Guarda el borrador de ruta (DrawRouteTool) → POST /routes. */
  const saveRouteDraft = useCallback(
    async (name: string) => {
      if (!datasetId || !routeDraft || routeDraft.stopKeys.length < 2) return null;
      const route = await mapsApi.createRoute(datasetId, name, routeDraft.stopKeys);
      setRouteDraft(null);
      return route;
    },
    [datasetId, routeDraft]
  );

  const clearRouteDraft = useCallback(() => setRouteDraft(null), []);

  return {
    tool,
    selectTool,
    heatmap,
    setHeatmap,
    heatmapOn,
    setHeatmapOn,
    connection,
    connectFirst,
    connectionPair,
    routeDraft,
    distance,
    handleStopClick,
    handleMapClick,
    resetConnection,
    saveRouteDraft,
    clearRouteDraft,
  };
};
