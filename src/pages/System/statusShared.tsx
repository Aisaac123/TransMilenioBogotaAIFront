import { Badge, Group, NumberInput, Switch, Text } from '@mantine/core';
import type React from 'react';

export type ConfigValue = number | boolean | string | null;
export type ConfigForm = Record<string, ConfigValue>;

export const fmtMb = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(0)} MB`);
export const fmtTime = (ts: number | null) =>
  ts ? new Date(ts).toLocaleTimeString('es-CO', { hour12: false }) : '—';

export const STATUS_COLOR: Record<string, string> = {
  running: 'green',
  pending: 'yellow',
  completed: 'blue',
  failed: 'red',
  cancelled: 'gray',
  canceled: 'gray',
};

export const STATUS_LABELS: Record<string, string> = {
  running: 'En curso',
  pending: 'En cola',
  completed: 'Completada',
  failed: 'Fallida',
  cancelled: 'Cancelada',
  canceled: 'Cancelada',
};

// Mismo criterio que History: 'weighted' es el alias del algoritmo ponderado
// sobre cromosoma individual; 'map'/'mapa' es el modo mapa de rutas.
export const MODE_LABELS: Record<string, string> = {
  individual: 'Individual',
  weighted: 'Individual',
  map: 'Mapa',
  mapa: 'Mapa',
};

export const ALGORITHM_LABELS: Record<string, string> = {
  weighted: 'Ponderado',
  nsga2: 'NSGA-II',
  nsga3: 'NSGA-III',
};

/** Punto pulsante para el indicador "en vivo". */
export const LiveDot = ({ on }: { on: boolean }) => (
  <span
    style={{
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: on ? 'var(--brand)' : 'var(--mantine-color-dimmed)',
      boxShadow: on ? '0 0 10px var(--brand-glow)' : 'none',
      animation: on ? 'live-pulse 1.6s ease-in-out infinite' : 'none',
      display: 'inline-block',
    }}
  />
);

export const Field = ({
  label,
  hint,
  children,
  overridden,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  overridden?: boolean;
}) => (
  <div>
    <Group gap={6} mb={4} wrap="nowrap">
      <Text size="sm" fw={600}>{label}</Text>
      {overridden && <Badge size="xs" variant="light" color="brand">personalizado</Badge>}
    </Group>
    {children}
    {hint && <Text size="xs" c="dimmed" mt={2}>{hint}</Text>}
  </div>
);

/** Fila-toggle compacta: texto a la izquierda, switch a la derecha. */
export const ToggleRow = ({
  label,
  hint,
  checked,
  overridden,
  onChange,
  last,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  overridden?: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}) => (
  <Group
    justify="space-between"
    wrap="nowrap"
    gap="md"
    px="md"
    py="sm"
    style={{
      borderBottom: last ? 'none' : '1px solid var(--mantine-color-default-border)',
    }}
  >
    <div style={{ minWidth: 0 }}>
      <Group gap={6} wrap="nowrap">
        <Text size="sm" fw={600}>{label}</Text>
        {overridden && <Badge size="xs" variant="light" color="brand">personalizado</Badge>}
      </Group>
      {hint && (
        <Text size="xs" c="dimmed" mt={2} lh={1.5}>{hint}</Text>
      )}
    </div>
    <Switch
      checked={checked}
      onChange={(e) => onChange(e.currentTarget.checked)}
      size="md"
      color="brand"
      style={{ flexShrink: 0 }}
    />
  </Group>
);

export const NumField = ({
  label,
  hint,
  value,
  overridden,
  onChange,
  min,
  max,
  step,
}: {
  label: string;
  hint?: string;
  value: number | null;
  overridden?: boolean;
  onChange: (v: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
}) => (
  <Field label={label} hint={hint} overridden={overridden}>
    <NumberInput
      size="sm"
      value={value ?? ''}
      onChange={(v) => onChange(v === '' ? null : Number(v))}
      min={min}
      max={max}
      step={step}
      allowDecimal={step !== undefined && step < 1}
      hideControls
    />
  </Field>
);

export const Stat = ({ label, value, accent }: { label: string; value: React.ReactNode; accent?: string }) => (
  <div>
    <Text size="xs" c="dimmed" tt="uppercase" lts={0.8}>{label}</Text>
    <Text size="xl" fw={800} ff="monospace" c={accent ?? 'inherit'} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {value}
    </Text>
  </div>
);
