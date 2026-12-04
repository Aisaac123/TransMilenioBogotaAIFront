import { memo } from 'react';
import { Polyline, Popup, Rectangle, Tooltip } from 'react-leaflet';
import type { MapRoadEdge, MapRoadNode } from '../../../services/types/maps.types';

interface RoadEditLayerProps {
  nodes: MapRoadNode[];
  edges: MapRoadEdge[];
  /** node_key del extremo pendiente de conectar (tool red vial). */
  pendingKey?: string | null;
  /** coords del extremo pendiente cuando aún no es nodo de la lista. */
  pendingPoint?: { lat: number; lon: number } | null;
  onDeleteNode?: (node: MapRoadNode) => void;
  onDeleteEdge?: (edge: MapRoadEdge) => void;
}

/** Malla vial propia del dataset: aristas verdes sólidas + nodos
 * cuadrados. Click en arista/nodo abre popup con opción de borrar —
 * igual que la capa de aristas virtuales pero para la red vial. */
const RoadEditLayer = memo(({
  nodes,
  edges,
  pendingKey,
  pendingPoint,
  onDeleteNode,
  onDeleteEdge,
}: RoadEditLayerProps) => (
  <>
    {edges.map((edge) => {
      if (
        edge.a_lat == null || edge.a_lon == null ||
        edge.b_lat == null || edge.b_lon == null
      ) {
        return null;
      }
      return (
        <Polyline
          key={`re-${edge.id}`}
          positions={[
            [edge.a_lat, edge.a_lon],
            [edge.b_lat, edge.b_lon],
          ]}
          pathOptions={{
            color: '#2f9e44',
            weight: 4,
            opacity: 0.9,
          }}
        >
          <Tooltip sticky>
            {edge.a_key} ↔ {edge.b_key}
            {edge.weight_km != null && ` · ${edge.weight_km.toFixed(2)} km`}
          </Tooltip>
          <Popup>
            <div style={{ minWidth: 180, fontSize: 12 }}>
              <strong>Arista vial</strong>
              <br />
              {edge.a_key} ↔ {edge.b_key}
              {edge.weight_km != null && (
                <>
                  <br />
                  peso: {edge.weight_km.toFixed(2)} km
                </>
              )}
              {edge.name && (
                <>
                  <br />
                  {edge.name}
                </>
              )}
              {onDeleteEdge && (
                <>
                  <br />
                  <button
                    type="button"
                    onClick={() => onDeleteEdge(edge)}
                    style={{
                      marginTop: 6,
                      padding: '3px 10px',
                      fontSize: 12,
                      color: '#c92a2a',
                      border: '1px solid #c92a2a',
                      borderRadius: 4,
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    Quitar arista vial
                  </button>
                </>
              )}
            </div>
          </Popup>
        </Polyline>
      );
    })}
    {nodes.map((node) => {
      const pending = node.node_key === pendingKey;
      const bounds: [[number, number], [number, number]] = [
        [node.lat - 0.00008, node.lon - 0.00008],
        [node.lat + 0.00008, node.lon + 0.00008],
      ];
      return (
        <Rectangle
          key={`rn-${node.id}`}
          bounds={bounds}
          pathOptions={{
            color: pending ? '#f08c00' : '#2f9e44',
            weight: pending ? 3 : 2,
            fillColor: pending ? '#ffd43b' : '#2f9e44',
            fillOpacity: pending ? 0.9 : 0.75,
          }}
        >
          <Tooltip sticky>
            {node.name || node.node_key}
            {pending ? ' · extremo pendiente' : ''}
          </Tooltip>
          <Popup>
            <div style={{ minWidth: 160, fontSize: 12 }}>
              <strong>Nodo vial</strong>
              <br />
              {node.name || node.node_key}
              <br />
              {node.lat.toFixed(5)}, {node.lon.toFixed(5)}
              {onDeleteNode && (
                <>
                  <br />
                  <button
                    type="button"
                    onClick={() => onDeleteNode(node)}
                    style={{
                      marginTop: 6,
                      padding: '3px 10px',
                      fontSize: 12,
                      color: '#c92a2a',
                      border: '1px solid #c92a2a',
                      borderRadius: 4,
                      background: 'transparent',
                      cursor: 'pointer',
                    }}
                  >
                    Eliminar nodo y sus aristas
                  </button>
                </>
              )}
            </div>
          </Popup>
        </Rectangle>
      );
    })}
    {pendingPoint && (
      <Rectangle
        bounds={[
          [pendingPoint.lat - 0.0001, pendingPoint.lon - 0.0001],
          [pendingPoint.lat + 0.0001, pendingPoint.lon + 0.0001],
        ]}
        pathOptions={{
          color: '#f08c00',
          weight: 3,
          fillColor: '#ffd43b',
          fillOpacity: 0.9,
        }}
      >
        <Tooltip sticky>Extremo pendiente — click en el segundo punto</Tooltip>
      </Rectangle>
    )}
  </>
));
RoadEditLayer.displayName = 'RoadEditLayer';

export default RoadEditLayer;
