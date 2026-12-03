import { Stack, Text } from '@mantine/core';

/** Leyenda flotante del mapa: paradas, red, zonas y aristas (§9.3). */
const MapLegend = () => (
  <div className="map-float map-float--legend map-glass">
    <Stack gap={6}>
      <Text
        size="xs"
        fw={700}
        c="dimmed"
        style={{ letterSpacing: '0.06em', textTransform: 'uppercase' }}
      >
        Leyenda
      </Text>
      <Stack gap={3}>
        <LegendDot color="#1971c2" label="Parada activa" />
        <LegendDot color="#ced4da" label="Parada inactiva" />
        <LegendDot color="#69db7c" label="Origen de conexión" />
        <LegendDot color="#fd7e14" label="Parada seleccionada" />
      </Stack>
      <Stack gap={3} mt={2}>
        <LegendLine color="#2f9e44" dashed label="Ruta" />
        <LegendLine color="#fab005" dashed label="Arista virtual" />
        <LegendDot color="#9c36b5" label="Zona (estrato)" square />
      </Stack>
      <Text size="xs" c="dimmed" mt={2}>
        ● tamaño ∝ √demanda
      </Text>
    </Stack>
  </div>
);

const LegendDot = ({
  color,
  label,
  square = false,
}: {
  color: string;
  label: string;
  square?: boolean;
}) => (
  <Text size="xs" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
    <span
      style={{
        width: 10,
        height: 10,
        borderRadius: square ? 2 : '50%',
        background: color,
        border: '1px solid rgba(255,255,255,0.25)',
        display: 'inline-block',
        flexShrink: 0,
      }}
    />
    {label}
  </Text>
);

const LegendLine = ({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) => (
  <Text size="xs" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
    <span
      style={{
        width: 14,
        height: 0,
        borderTop: `2px ${dashed ? 'dashed' : 'solid'} ${color}`,
        display: 'inline-block',
        flexShrink: 0,
      }}
    />
    {label}
  </Text>
);

export default MapLegend;
