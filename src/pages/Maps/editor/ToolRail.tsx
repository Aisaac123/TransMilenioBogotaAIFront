import { ActionIcon, Divider, Stack, Tooltip } from '@mantine/core';
import {
  Flame,
  MapPinPlus,
  MousePointer2,
  Route,
  Spline,
  Trash2,
} from 'lucide-react';
import type { MapTool } from '../../../hooks/useMapEditor';

interface ToolRailProps {
  tool: MapTool;
  onToolChange: (tool: MapTool) => void;
  heatmapOn: boolean;
  onToggleHeatmap: () => void;
}

// La tool "route" (borrador manual de rutas) está oculta: las rutas
// finales las genera el GA — el draft manual confundía.
const TOOLS: { value: MapTool; label: string; icon: React.ReactNode }[] = [
  { value: 'pan', label: 'Seleccionar / inspeccionar', icon: <MousePointer2 size={17} /> },
  { value: 'add', label: 'Añadir parada (click en el mapa)', icon: <MapPinPlus size={17} /> },
  { value: 'connect', label: 'Conectar paradas y medir distancia', icon: <Route size={17} /> },
  { value: 'road', label: 'Editar malla vial: traza una vía, arrastra nodos', icon: <Spline size={17} /> },
  { value: 'delete', label: 'Eliminar parada', icon: <Trash2 size={17} /> },
];

/** Rail vertical flotante de herramientas del editor (§9.2). */
const ToolRail = ({ tool, onToolChange, heatmapOn, onToggleHeatmap }: ToolRailProps) => (
  <div className="map-float map-float--rail map-glass">
    <Stack gap={4}>
      {TOOLS.map((t) => (
        <Tooltip key={t.value} label={t.label} position="right" withArrow>
          <ActionIcon
            variant={tool === t.value ? 'filled' : 'subtle'}
            color={tool === t.value ? 'teal' : 'gray'}
            size="lg"
            radius="md"
            onClick={() => onToolChange(t.value)}
            aria-label={t.label}
          >
            {t.icon}
          </ActionIcon>
        </Tooltip>
      ))}
    </Stack>
    <Divider my={4} />
    <Tooltip label={heatmapOn ? 'Ocultar calor' : 'Capa de calor'} position="right" withArrow>
      <ActionIcon
        variant={heatmapOn ? 'filled' : 'subtle'}
        color={heatmapOn ? 'orange' : 'gray'}
        size="lg"
        radius="md"
        onClick={onToggleHeatmap}
        aria-label="Capa de calor"
      >
        <Flame size={17} />
      </ActionIcon>
    </Tooltip>
  </div>
);

export default ToolRail;
