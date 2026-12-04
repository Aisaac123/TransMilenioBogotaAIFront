import { memo } from 'react';
import { Polyline, Popup, Tooltip } from 'react-leaflet';
import type { MapStopConnection } from '../../../services/types/maps.types';

interface ConnectionsLayerProps {
  connections: MapStopConnection[];
  onCreateEdge?: (connection: MapStopConnection) => void;
}

/** Líneas parada→nodo de red para paradas FUERA de la red (stop_key que
 * no es nodo del grafo: las creadas a mano o importadas con otro id).
 * Las que están on_network no necesitan línea: la parada ES el nodo.
 * Click en la línea abre popup con la opción de crear la arista virtual
 * parada↔nodo — así se "engancha" la parada a la malla vial. */
const ConnectionsLayer = memo(({ connections, onCreateEdge }: ConnectionsLayerProps) => (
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
            weight: 2,
            dashArray: '3 5',
            opacity: 0.75,
          }}
        >
          <Tooltip sticky>
            {c.stop_key} → nodo {c.node_id}
            {c.dist_m != null && ` · ${c.dist_m.toFixed(0)} m en recta`}
          </Tooltip>
          <Popup>
            <div style={{ minWidth: 170, fontSize: 12 }}>
              <strong>Conexión a la red</strong>
              <br />
              {c.stop_key} → nodo {c.node_id}
              {c.dist_m != null && (
                <>
                  <br />
                  {c.dist_m.toFixed(0)} m en recta
                </>
              )}
              {onCreateEdge && (
                <>
                  <br />
                  <button
                    type="button"
                    onClick={() => onCreateEdge(c)}
                    style={{
                      marginTop: 6,
                      padding: '3px 10px',
                      fontSize: 12,
                      color: '#1971c2',
                      border: '1px solid #1971c2',
                      borderRadius: 4,
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    Crear arista virtual al nodo
                  </button>
                </>
              )}
            </div>
          </Popup>
        </Polyline>
      ))}
  </>
));
ConnectionsLayer.displayName = 'ConnectionsLayer';

export default ConnectionsLayer;
