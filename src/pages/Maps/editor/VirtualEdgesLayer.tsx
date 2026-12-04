import { memo } from 'react';
import { Polyline, Popup, Tooltip } from 'react-leaflet';
import type { MapVirtualEdge } from '../../../services/types/maps.types';

interface VirtualEdgesLayerProps {
  edges: MapVirtualEdge[];
  onDelete?: (edge: MapVirtualEdge) => void;
}

/** Aristas virtuales: línea punteada entre extremos con coords
 * (las que tienen un extremo "EDGE:" o parada inexistente no se dibujan).
 * Click abre popup con la ficha y opción de quitar la arista. */
const VirtualEdgesLayer = memo(({ edges, onDelete }: VirtualEdgesLayerProps) => (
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
          key={edge.id}
          positions={[
            [edge.a_lat, edge.a_lon],
            [edge.b_lat, edge.b_lon],
          ]}
          pathOptions={{
            color: '#fab005',
            weight: 3,
            dashArray: '4 6',
            opacity: 0.85,
          }}
        >
          <Tooltip sticky>
            {edge.stop_key_a} ↔ {edge.stop_key_b}
            {edge.weight_km != null && ` · ${edge.weight_km.toFixed(2)} km`}
          </Tooltip>
          <Popup>
            <div style={{ minWidth: 180, fontSize: 12 }}>
              <strong>Arista virtual</strong>
              <br />
              {edge.stop_key_a} ↔ {edge.stop_key_b}
              {edge.weight_km != null && (
                <>
                  <br />
                  peso: {edge.weight_km.toFixed(2)} km
                </>
              )}
              {onDelete && (
                <>
                  <br />
                  <button
                    type="button"
                    onClick={() => onDelete(edge)}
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
                    Quitar arista
                  </button>
                </>
              )}
            </div>
          </Popup>
        </Polyline>
      );
    })}
  </>
));
VirtualEdgesLayer.displayName = 'VirtualEdgesLayer';

export default VirtualEdgesLayer;
