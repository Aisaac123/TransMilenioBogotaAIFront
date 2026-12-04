import { memo } from 'react';
import { Polyline, Popup, Tooltip } from 'react-leaflet';
import type { MapRouteDraft, MapStopListItem } from '../../../services/types/maps.types';

interface RoutesLayerProps {
  routes: MapRouteDraft[];
  stops: MapStopListItem[];
  onDelete?: (route: MapRouteDraft) => void;
  onRecompute?: (route: MapRouteDraft) => void;
}

const ROUTE_COLORS = [
  '#e64980', '#ae3ec9', '#7048e8', '#4263eb', '#0ca678',
  '#f08c00', '#e8590c', '#495057',
];

const actionButtonStyle: React.CSSProperties = {
  marginTop: 6,
  padding: '3px 10px',
  fontSize: 12,
  border: '1px solid #868e96',
  borderRadius: 4,
  background: 'transparent',
  cursor: 'pointer',
};

/** Rutas draft: polyline por secuencia de paradas + km si están calculados.
 * Las coords salen del lookup de stops (geom_geojson puede ser null).
 * Click abre popup con ficha y acciones (recalcular / eliminar). */
const RoutesLayer = memo(({ routes, stops, onDelete, onRecompute }: RoutesLayerProps) => {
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
            <Popup>
              <div style={{ minWidth: 180, fontSize: 12 }}>
                <strong>{route.name}</strong>
                <br />
                {route.stop_keys.length} paradas
                {route.total_distance_km != null && (
                  <>
                    <br />
                    {route.total_distance_km.toFixed(2)} km
                  </>
                )}
                {(onRecompute || onDelete) && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    {onRecompute && (
                      <button
                        type="button"
                        onClick={() => onRecompute(route)}
                        style={actionButtonStyle}
                      >
                        Recalcular
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(route)}
                        style={{ ...actionButtonStyle, color: '#c92a2a', borderColor: '#c92a2a' }}
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                )}
              </div>
            </Popup>
          </Polyline>
        );
      })}
    </>
  );
});
RoutesLayer.displayName = 'RoutesLayer';

export default RoutesLayer;
