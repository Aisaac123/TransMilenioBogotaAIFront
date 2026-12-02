import { Polyline, Tooltip } from 'react-leaflet';
import type { MapVirtualEdge } from '../../../services/types/maps.types';

interface VirtualEdgesLayerProps {
  edges: MapVirtualEdge[];
}

/** Aristas virtuales: línea punteada entre extremos con coords
 * (las que tienen un extremo "EDGE:" o parada inexistente no se dibujan). */
const VirtualEdgesLayer = ({ edges }: VirtualEdgesLayerProps) => (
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
            weight: 2,
            dashArray: '4 6',
            opacity: 0.8,
          }}
        >
          <Tooltip sticky>
            {edge.stop_key_a} ↔ {edge.stop_key_b}
            {edge.weight_km != null && ` · ${edge.weight_km.toFixed(2)} km`}
          </Tooltip>
        </Polyline>
      );
    })}
  </>
);

export default VirtualEdgesLayer;
