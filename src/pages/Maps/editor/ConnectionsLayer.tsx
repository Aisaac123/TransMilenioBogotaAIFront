import { Polyline, Tooltip } from 'react-leaflet';
import type { MapStopConnection } from '../../../services/types/maps.types';

interface ConnectionsLayerProps {
  connections: MapStopConnection[];
}

/** Líneas parada→nodo de red para paradas FUERA de la red (stop_key que
 * no es nodo del grafo: las creadas a mano o importadas con otro id).
 * Las que están on_network no necesitan línea: la parada ES el nodo. */
const ConnectionsLayer = ({ connections }: ConnectionsLayerProps) => (
  <>
    {connections
      .filter((c) => !c.on_network && c.node_lat != null && c.node_lon != null)
      .map((c) => (
        <Polyline
          key={c.stop_key}
          positions={[
            [c.lat, c.lon],
            [c.node_lat as number, c.node_lon as number],
          ]}
          pathOptions={{
            color: '#495057',
            weight: 1.5,
            dashArray: '3 5',
            opacity: 0.7,
          }}
        >
          <Tooltip sticky>
            {c.stop_key} → nodo {c.node_id}
            {c.dist_m != null && ` · ${c.dist_m.toFixed(0)} m en recta`}
          </Tooltip>
        </Polyline>
      ))}
  </>
);

export default ConnectionsLayer;
