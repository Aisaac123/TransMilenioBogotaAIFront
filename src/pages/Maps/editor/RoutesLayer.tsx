import { Polyline, Tooltip } from 'react-leaflet';
import type { MapRouteDraft, MapStopListItem } from '../../../services/types/maps.types';

interface RoutesLayerProps {
  routes: MapRouteDraft[];
  stops: MapStopListItem[];
}

const ROUTE_COLORS = [
  '#e64980', '#ae3ec9', '#7048e8', '#4263eb', '#0ca678',
  '#f08c00', '#e8590c', '#495057',
];

/** Rutas draft: polyline por secuencia de paradas + km si están calculados.
 * Las coords salen del lookup de stops (geom_geojson puede ser null). */
const RoutesLayer = ({ routes, stops }: RoutesLayerProps) => {
  const byKey = new Map(stops.map((s) => [s.stop_key, s]));

  return (
    <>
      {routes.filter((r) => r.is_active).map((route, idx) => {
        const coords = (route.stop_keys ?? [])
          .map((k) => byKey.get(k))
          .filter((s): s is MapStopListItem => !!s)
          .map((s) => [s.lat, s.lon] as [number, number]);
        if (coords.length < 2) return null;
        const color = ROUTE_COLORS[idx % ROUTE_COLORS.length];
        return (
          <Polyline
            key={route.id}
            positions={coords}
            pathOptions={{ color, weight: 4, opacity: 0.75 }}
          >
            <Tooltip sticky>
              <strong>{route.name}</strong>
              <br />
              {route.stop_keys.length} paradas
              {route.total_distance_km != null &&
                ` · ${route.total_distance_km.toFixed(2)} km`}
            </Tooltip>
          </Polyline>
        );
      })}
    </>
  );
};

export default RoutesLayer;
