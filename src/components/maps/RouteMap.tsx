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

const ROUTE_SHADES_DARK = ['#34d399', '#6ee7b7', '#10b981', '#a7f3d0', '#059669', '#d1fae5', '#047857'];
const ROUTE_SHADES_LIGHT = ['#047857', '#059669', '#065f46', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'];
const DASH_PATTERNS = ['solid', 'dot', 'dash'] as const;

const RouteMap = ({ routes, center = [4.71, -74.07], zoom = 12 }: RouteMapProps) => {
  const isDark = useComputedColorScheme('light') === 'dark';
  const theme = useMantineTheme();

  // OpenStreetMap estándar: gratuito, sin API key. En modo oscuro el tile
  // pane se oscurece vía CSS (ver index.css).
  const tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  const attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

  return (
    <MapContainer {...({ center, zoom, style: { height: '100%', width: '100%', borderRadius: theme.radius.md, background: 'var(--mantine-color-body)' } } as MapContainerProps)}>
      <TileLayer {...({ attribution, url: tileUrl } as TileLayerProps)} />
      {routes.map((route, index) => {
        const positions = route.stops.map((stop) => [stop.lat, stop.lng] as [number, number]);
        const shades = isDark ? ROUTE_SHADES_DARK : ROUTE_SHADES_LIGHT;
        const color = shades[index % shades.length];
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
