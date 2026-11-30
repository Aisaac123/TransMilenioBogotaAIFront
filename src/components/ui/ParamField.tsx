import type { ReactNode } from 'react';
import { Card, Group, NumberInput, Select, SimpleGrid, Slider, Stack, Switch, Text } from '@mantine/core';
import InfoTooltip from './InfoTooltip';
import SectionHeader from './SectionHeader';

interface SectionCardProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
}

export const SectionCard = ({ title, description, icon, children }: SectionCardProps) => (
  <Card withBorder padding="lg" radius="lg" className="section-card">
    <Stack gap="lg">
      <SectionHeader title={title} description={description} icon={icon} />
      {children}
    </Stack>
  </Card>
);

interface LabeledProps {
  label: string;
  tooltip?: string;
}

export const FieldLabel = ({ label, tooltip }: LabeledProps) => (
  <Group gap={4} wrap="nowrap">
    <Text size="xs" fw={600} tt="uppercase" style={{ letterSpacing: '0.05em' }}>
      {label}
    </Text>
    {tooltip && <InfoTooltip content={tooltip} />}
  </Group>
);

interface NumFieldProps extends LabeledProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  step?: number;
  min?: number;
  max?: number;
  decimalScale?: number;
}

export const NumField = ({ label, tooltip, value, onChange, disabled, step = 1, min, max, decimalScale }: NumFieldProps) => (
  <NumberInput
    label={<FieldLabel label={label} tooltip={tooltip} />}
    value={value}
    onChange={(v) => onChange(typeof v === 'number' ? v : Number(v) || 0)}
    disabled={disabled}
    step={step}
    min={min}
    max={max}
    decimalScale={decimalScale ?? (step < 1 ? 2 : 0)}
    allowDecimal={step < 1}
  />
);

interface BoolFieldProps extends LabeledProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export const BoolField = ({ label, tooltip, checked, onChange, disabled }: BoolFieldProps) => (
  <Switch
    label={<FieldLabel label={label} tooltip={tooltip} />}
    checked={checked}
    onChange={(e) => onChange(e.currentTarget.checked)}
    disabled={disabled}
  />
);

interface SelectFieldProps extends LabeledProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
}

export const SelectField = ({ label, tooltip, value, onChange, options, disabled }: SelectFieldProps) => (
  <Select
    label={<FieldLabel label={label} tooltip={tooltip} />}
    data={options}
    value={value}
    onChange={(v) => v && onChange(v)}
    disabled={disabled}
    allowDeselect={false}
  />
);

interface IntSliderFieldProps extends LabeledProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  min: number;
  max: number;
  step?: number;
  /** Texto junto al valor (ej. "10", "0.10"). Default: el número tal cual. */
  format?: (value: number) => string;
}

/** Slider entero con etiqueta y valor visible — más intuitivo que NumberInput para rangos amplios. */
export const IntSliderField = ({ label, tooltip, value, onChange, disabled, min, max, step = 1, format }: IntSliderFieldProps) => (
  <Stack gap={4}>
    <Group justify="space-between">
      <FieldLabel label={label} tooltip={tooltip} />
      <Text size="sm" fw={700} ff="monospace" c="brand">{format ? format(value) : value}</Text>
    </Group>
    <Slider
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={onChange}
      disabled={disabled}
      size="sm"
    />
  </Stack>
);

interface SliderFieldProps extends LabeledProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  displayValue?: string;
}

export const SliderField = ({ label, tooltip, value, onChange, disabled, displayValue }: SliderFieldProps) => (
  <Stack gap={4}>
    <Group justify="space-between">
      <FieldLabel label={label} tooltip={tooltip} />
      <Text size="sm" fw={700} ff="monospace" c="brand">{displayValue ?? `${(value * 100).toFixed(0)}%`}</Text>
    </Group>
    <Slider
      min={0}
      max={1}
      step={0.01}
      value={value}
      onChange={onChange}
      disabled={disabled}
      size="sm"
    />
  </Stack>
);

export const FieldGrid = ({ children }: { children: ReactNode }) => (
  <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
    {children}
  </SimpleGrid>
);

export const SubsectionLabel = ({ children }: { children: ReactNode }) => (
  <Text
    className="subsection-label"
    size="xs"
    fw={700}
    tt="uppercase"
    c="dimmed"
    style={{ letterSpacing: '0.08em' }}
  >
    {children}
  </Text>
);
