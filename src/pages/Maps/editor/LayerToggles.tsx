import { Checkbox, Popover, Stack, Text } from '@mantine/core';
import { Layers } from 'lucide-react';

export interface LayerVisibility {
  stops: boolean;
  streets: boolean;
  satellite: boolean;
  network: boolean;
  connections: boolean;
  zones: boolean;
  routes: boolean;
  virtualEdges: boolean;
  roadMesh: boolean;
}

interface LayerTogglesProps {
  value: LayerVisibility;
  onChange: (next: LayerVisibility) => void;
}

const ITEMS: { key: keyof LayerVisibility; label: string }[] = [
  { key: 'stops', label: 'Paradas' },
  { key: 'streets', label: 'Calles reales (malla vial Bogotá)' },
  { key: 'satellite', label: 'Satélite (en vez de calles)' },
  { key: 'network', label: 'Grafo GA (paradas)' },
  { key: 'connections', label: 'Conexiones a la red' },
  { key: 'zones', label: 'Zonas (estrato)' },
  { key: 'routes', label: 'Rutas' },
  { key: 'virtualEdges', label: 'Aristas virtuales' },
  { key: 'roadMesh', label: 'Malla vial (edición)' },
];

/** Selector de capas visibles del editor — hace el mapa legible:
 * se puede apagar la red o las conexiones cuando estorban. */
const LayerToggles = ({ value, onChange }: LayerTogglesProps) => (
  <Popover position="bottom-start" shadow="md" width={200}>
    <Popover.Target>
      <div
        className="map-glass"
        style={{
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 12px',
        }}
      >
        <Layers size={14} />
        <Text size="sm" fw={600}>Capas</Text>
      </div>
    </Popover.Target>
    <Popover.Dropdown>
      <Stack gap={6}>
        {ITEMS.map((item) => (
          <Checkbox
            key={item.key}
            size="xs"
            label={item.label}
            checked={value[item.key]}
            onChange={(e) => onChange({ ...value, [item.key]: e.currentTarget.checked })}
          />
        ))}
      </Stack>
    </Popover.Dropdown>
  </Popover>
);

export default LayerToggles;
