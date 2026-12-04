import { memo } from 'react';
import { CircleMarker, Popup, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import type { MapStopListItem } from '../../../services/types/maps.types';

interface StopsLayerProps {
  stops: MapStopListItem[];
  selectedStopId: number | null;
  connectFirstId: number | null;
  renderer?: L.Renderer;
  onSelect: (stop: MapStopListItem) => void;
}

const MAX_RADIUS = 14;
const MIN_RADIUS = 4;

/** Radio proporcional a sqrt(demand): legible sin saturar el mapa. */
const radiusFor = (demand: number, maxDemand: number): number => {
  if (maxDemand <= 0) return MIN_RADIUS;
  return MIN_RADIUS + (MAX_RADIUS - MIN_RADIUS) * Math.sqrt(demand / maxDemand);
};

interface StopMarkerProps {
  stop: MapStopListItem;
  radius: number;
  selected: boolean;
  isFirst: boolean;
  renderer?: L.Renderer;
  onSelect: (stop: MapStopListItem) => void;
}

/** Marker memoizado: al crear/borrar UNA parada solo se renderiza la
 * nueva — sin esto, upsertStop re-renderizaba los ~8k CircleMarker y
 * el mapa "parpadeaba" entero. */
const StopMarker = memo(
  ({ stop, radius, selected, isFirst, renderer, onSelect }: StopMarkerProps) => (
    <CircleMarker
      center={[stop.lat, stop.lon]}
      radius={radius}
      renderer={renderer}
      pathOptions={{
        color: isFirst ? '#2f9e44' : selected ? '#fd7e14' : stop.is_active ? '#1971c2' : '#868e96',
        weight: selected || isFirst ? 3 : 1,
        fillColor: isFirst ? '#69db7c' : stop.is_active ? '#4dabf7' : '#ced4da',
        fillOpacity: stop.is_active ? 0.75 : 0.4,
      }}
      eventHandlers={{
        click: () => onSelect(stop),
      }}
    >
      <Tooltip direction="top" offset={[0, -4]}>
        {stop.name} · demanda {stop.demand?.toFixed(1) ?? '0'}
      </Tooltip>
      <Popup>
        <strong>{stop.name}</strong>
        <br />
        {stop.stop_key}
        {stop.zone_id ? ` · ${stop.zone_id}` : ''}
        <br />
        demanda: {stop.demand?.toFixed(2) ?? '0'}
      </Popup>
    </CircleMarker>
  )
);
StopMarker.displayName = 'StopMarker';

/** Capa de paradas: color por estado/herramienta, tamaño por demanda (§9.3).
 * Memoizada: sin esto, cualquier estado de la página (modal de ruta,
 * panel, stats) re-renderizaba los ~8k CircleMarker y el mapa
 * "parpadeaba" como si se recargara. */
const StopsLayer = memo(({
  stops,
  selectedStopId,
  connectFirstId,
  renderer,
  onSelect,
}: StopsLayerProps) => {
  const maxDemand = stops.reduce((m, s) => Math.max(m, s.demand || 0), 0);

  return (
    <>
      {stops.map((stop) => (
        <StopMarker
          key={stop.id}
          stop={stop}
          radius={radiusFor(stop.demand || 0, maxDemand)}
          selected={stop.id === selectedStopId}
          isFirst={stop.id === connectFirstId}
          renderer={renderer}
          onSelect={onSelect}
        />
      ))}
    </>
  );
});
StopsLayer.displayName = 'StopsLayer';

export default StopsLayer;
