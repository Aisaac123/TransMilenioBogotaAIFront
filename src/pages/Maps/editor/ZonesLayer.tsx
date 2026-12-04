import { memo, useMemo } from 'react';
import { GeoJSON } from 'react-leaflet';
import type { ZonesGeoJSON } from '../../../services/types/maps.types';

interface ZonesLayerProps {
  zones: ZonesGeoJSON | null;
}

/** Escala estrato 1-6 → color (verde→rojo, convención DNP de estratos). */
const STRATUM_COLORS = [
  '#2f9e44', '#66a80f', '#e67700', '#d9480f', '#c2255c', '#862e9c',
];

const colorFor = (stratumMean: number | null): string => {
  if (stratumMean == null) return '#1971c2';
  const idx = Math.max(0, Math.min(6, Math.round(stratumMean) - 1));
  return STRATUM_COLORS[idx];
};

/** Polígonos UPZ/comuna coloreados por estrato medio (§9.1 ZonesLayer). */
const ZonesLayer = memo(({ zones }: ZonesLayerProps) => {
  const data = useMemo(() => {
    if (!zones) return null;
    // L.geoJSON acepta el FeatureCollection tal cual.
    return zones as unknown as GeoJSON.GeoJsonObject;
  }, [zones]);

  if (!data) return null;

  return (
    <GeoJSON
      data={data}
      style={(feature) => {
        const props = feature?.properties as
          | { stratum_mean?: number | null }
          | undefined;
        const color = colorFor(props?.stratum_mean ?? null);
        return {
          color,
          weight: 1.5,
          fillColor: color,
          fillOpacity: 0.15,
        };
      }}
      onEachFeature={(feature, layer) => {
        const props = feature.properties as {
          code?: string;
          name?: string;
          stratum_mean?: number | null;
          population?: number | null;
        };
        layer.bindTooltip(
          `${props.name ?? props.code ?? 'zona'} · estrato ${props.stratum_mean ?? '—'}` +
            (props.population ? ` · ${props.population.toLocaleString('es-CO')} hab` : ''),
          { sticky: true }
        );
      }}
    />
  );
});
ZonesLayer.displayName = 'ZonesLayer';

export { STRATUM_COLORS };
export default ZonesLayer;
