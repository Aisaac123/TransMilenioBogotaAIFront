import { Paper, Stack, Text } from '@mantine/core';

/** Leyenda del mapa: colores de paradas + nota del heatmap (§9.3). */
const MapLegend = () => (
  <Paper
    withBorder
    radius="md"
    p="xs"
    style={{ position: 'absolute', bottom: 12, right: 12, zIndex: 1000, pointerEvents: 'none' }}
  >
    <Stack gap={4}>
      <Text size="xs" fw={600}>Paradas</Text>
      <Stack gap={2}>
        <LegendDot color="#4dabf7" label="Activa" />
        <LegendDot color="#ced4da" label="Inactiva" />
        <LegendDot color="#69db7c" label="Origen conexión" />
        <LegendDot color="#fd7e14" label="Seleccionada" />
      </Stack>
      <Text size="xs" c="dimmed" mt={4}>
        ● tamaño ∝ √demanda
      </Text>
    </Stack>
  </Paper>
);

const LegendDot = ({ color, label }: { color: string; label: string }) => (
  <Text size="xs" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
    <span
      style={{
        width: 10,
        height: 10,
        borderRadius: '50%',
        background: color,
        border: '1px solid #868e96',
        display: 'inline-block',
      }}
    />
    {label}
  </Text>
);

export default MapLegend;
