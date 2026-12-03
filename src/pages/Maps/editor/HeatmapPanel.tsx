import {
  Group,
  Popover,
  SegmentedControl,
  Select,
  Slider,
  Stack,
  Text,
} from '@mantine/core';
import { Flame } from 'lucide-react';
import type {
  HeatGradient,
  HeatmapConfig,
  HeatMode,
  HeatNormalize,
  MapStopListItem,
} from '../../../services/types/maps.types';
import {
  discoverAttrVariables,
  gradientCss,
  HEAT_VARIABLES,
  variableValue,
} from './heatVariables';

interface HeatmapPanelProps {
  stops: MapStopListItem[];
  config: HeatmapConfig;
  onChange: (config: HeatmapConfig) => void;
}

const GRADIENT_OPTIONS = [
  { value: 'viridis', label: 'Viridis' },
  { value: 'inferno', label: 'Inferno' },
  { value: 'magma', label: 'Magma' },
  { value: 'turbo', label: 'Turbo' },
  { value: 'mono', label: 'Mono' },
];

/** Panel de la capa de calor (§9.3): variable, modo, controles, leyenda. */
const HeatmapPanel = ({ stops, config, onChange }: HeatmapPanelProps) => {
  const set = <K extends keyof HeatmapConfig>(key: K, value: HeatmapConfig[K]) =>
    onChange({ ...config, [key]: value });

  const attrVars = discoverAttrVariables(stops);
  const variableOptions = [
    {
      group: 'Base',
      items: HEAT_VARIABLES.map((v) => ({ value: v.id, label: v.label })),
    },
    ...(attrVars.length > 0
      ? [{
          group: 'Atributos custom',
          items: attrVars.map((v) => ({ value: v.id, label: v.label })),
        }]
      : []),
  ];

  // Rango real de la variable sobre el dataset (para la leyenda).
  const values = stops
    .map((s) => variableValue(s, config.variable))
    .filter((v): v is number => v !== null);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 0;

  return (
    <Popover position="bottom-start" shadow="md" width={320}>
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
          <Flame size={14} />
          <Text size="sm" fw={600}>Calor</Text>
        </div>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap="sm">
          <Select
            label="Variable"
            size="xs"
            data={variableOptions}
            value={config.variable}
            onChange={(v) => v && set('variable', v)}
            searchable
          />
          <SegmentedControl
            size="xs"
            value={config.mode}
            onChange={(v) => set('mode', v as HeatMode)}
            data={[
              { value: 'point', label: 'Puntos' },
              { value: 'grid', label: 'Grid' },
            ]}
          />
          {config.mode === 'grid' && (
            <>
              <Select
                label="Agregación"
                size="xs"
                data={[
                  { value: 'sum', label: 'Suma' },
                  { value: 'avg', label: 'Promedio' },
                  { value: 'count', label: 'Conteo' },
                ]}
                value={config.aggregation}
                onChange={(v) => v && set('aggregation', v as HeatmapConfig['aggregation'])}
              />
              <div>
                <Text size="xs" c="dimmed" mb={4}>
                  Celda: {(config.cellMeters / 1000).toFixed(1)} km
                </Text>
                <Slider
                  min={200}
                  max={2000}
                  step={100}
                  value={config.cellMeters}
                  onChange={(v) => set('cellMeters', v)}
                  label={(v) => `${(v / 1000).toFixed(1)}km`}
                />
              </div>
            </>
          )}
          <Group grow>
            <Select
              label="Radio"
              size="xs"
              data={['25', '45', '70', '110'].map((v) => ({ value: v, label: `${v}px` }))}
              value={String(config.radius)}
              onChange={(v) => v && set('radius', Number(v))}
            />
            <Select
              label="Blur"
              size="xs"
              data={['15', '25', '45'].map((v) => ({ value: v, label: `${v}px` }))}
              value={String(config.blur)}
              onChange={(v) => v && set('blur', Number(v))}
            />
          </Group>
          <Select
            label="Gradiente"
            size="xs"
            data={GRADIENT_OPTIONS}
            value={config.gradient}
            onChange={(v) => v && set('gradient', v as HeatGradient)}
          />
          <Select
            label="Normalización"
            size="xs"
            data={[
              { value: 'linear', label: 'Lineal' },
              { value: 'sqrt', label: '√ (recomendada)' },
              { value: 'log', label: 'Log' },
            ]}
            value={config.normalize}
            onChange={(v) => v && set('normalize', v as HeatNormalize)}
          />
          <div>
            <Text size="xs" c="dimmed" mb={4}>
              Opacidad: {Math.round(config.opacity * 100)}%
            </Text>
            <Slider
              min={0.1}
              max={1}
              step={0.05}
              value={config.opacity}
              onChange={(v) => set('opacity', v)}
            />
          </div>
          <Stack gap={2}>
            <div
              style={{
                height: 10,
                borderRadius: 4,
                background: gradientCss(config.gradient),
              }}
            />
            <Group justify="space-between">
              <Text size="xs" c="dimmed">
                {min.toFixed(1)}
              </Text>
              <Text size="xs" c="dimmed">
                {max.toFixed(1)}
              </Text>
            </Group>
          </Stack>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
};

export default HeatmapPanel;
