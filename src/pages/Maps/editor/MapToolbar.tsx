import { Button, Group, Paper, Text, Tooltip } from '@mantine/core';
import {
  Flame,
  MapPinPlus,
  MousePointer2,
  Route,
  Trash2,
  Waypoints,
} from 'lucide-react';
import type { MapTool } from '../../../hooks/useMapEditor';

interface MapToolbarProps {
  tool: MapTool;
  onToolChange: (tool: MapTool) => void;
  heatmapOn: boolean;
  onToggleHeatmap: () => void;
  connectHint: string | null;
}

const TOOLS: { value: MapTool; label: string; icon: React.ReactNode }[] = [
  { value: 'pan', label: 'Seleccionar', icon: <MousePointer2 size={15} /> },
  { value: 'add', label: 'Añadir parada', icon: <MapPinPlus size={15} /> },
  { value: 'connect', label: 'Conectar paradas', icon: <Route size={15} /> },
  { value: 'route', label: 'Dibujar ruta', icon: <Waypoints size={15} /> },
  { value: 'delete', label: 'Eliminar parada', icon: <Trash2 size={15} /> },
];

/** Barra de herramientas del editor (§9.2). */
const MapToolbar = ({
  tool,
  onToolChange,
  heatmapOn,
  onToggleHeatmap,
  connectHint,
}: MapToolbarProps) => (
  <Paper withBorder radius="lg" px="sm" py={6} className="section-card">
    <Group gap={4} wrap="nowrap">
      {TOOLS.map((t) => (
        <Tooltip key={t.value} label={t.label} position="bottom">
          <Button
            variant={tool === t.value ? 'filled' : 'subtle'}
            size="compact-sm"
            color={tool === t.value ? 'blue' : 'gray'}
            onClick={() => onToolChange(t.value)}
            aria-label={t.label}
          >
            {t.icon}
          </Button>
        </Tooltip>
      ))}
      <Button
        variant={heatmapOn ? 'filled' : 'subtle'}
        color={heatmapOn ? 'orange' : 'gray'}
        size="compact-sm"
        leftSection={<Flame size={15} />}
        onClick={onToggleHeatmap}
      >
        Calor
      </Button>
      {connectHint && (
        <Text size="xs" c="dimmed" ml="xs">
          {connectHint}
        </Text>
      )}
    </Group>
  </Paper>
);

export default MapToolbar;
