import { MapContainer, Marker, Polyline, Popup, TileLayer } from 'react-leaflet';
import type { MapContainerProps, TileLayerProps } from 'react-leaflet';
import { useComputedColorScheme, useMantineTheme } from '@mantine/core';
import type { Route } from '../../services/types/optimization.types';
import 'leaflet/dist/leaflet.css';

interface RouteMapProps {
  routes: Route[];
  center?: [number, number];
  zoom?: number;
}

const GRAY_SHADES = ['#111111', '#3d3d3d', '#6e6e6e', '#9c9c9c', '#c4c4c4', '#5a5a5a', '#828282'];
const DASH_PATTERNS = ['solid', 'dot', 'dash'] as const;

const RouteMap = ({ routes, center = [4.71, -74.07], zoom = 12 }: RouteMapProps) => {
  const isDark = useComputedColorScheme('light') === 'dark';
  const theme = useMantineTheme();

  const tileUrl = isDark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';
  const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>';

  return (
    <MapContainer {...({ center, zoom, style: { height: '100%', width: '100%', borderRadius: theme.radius.md } } as MapContainerProps)}>
      <TileLayer {...({ attribution, url: tileUrl } as TileLayerProps)} />
      {routes.map((route, index) => {
        const positions = route.stops.map((stop) => [stop.lat, stop.lng] as [number, number]);
        const color = GRAY_SHADES[index % GRAY_SHADES.length];
        const dashArray = DASH_PATTERNS[index % DASH_PATTERNS.length];
        const dashStyle = dashArray === 'dot' ? '2 6' : dashArray === 'dash' ? '8 6' : undefined;

        return (
          <div key={route.id}>
            <Polyline positions={positions} pathOptions={{ color, weight: 4, dashArray: dashStyle }} />
            {route.stops.map((stop) => (
              <Marker key={stop.id} position={[stop.lat, stop.lng]}>
                <Popup>
                  <div>
                    <strong>{stop.name}</strong>
                    <br />
                    Demanda: {stop.demand}
                    <br />
                    Estrato: {stop.stratum}
                  </div>
                </Popup>
              </Marker>
            ))}
          </div>
        );
      })}
    </MapContainer>
  );
};

export default RouteMap;
