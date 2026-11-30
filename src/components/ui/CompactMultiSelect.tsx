import { useState } from 'react';
import {
  Group,
  Pill,
  PillsInput,
  Popover,
  ScrollArea,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { Check, ChevronDown, X } from 'lucide-react';
import type { ReactNode } from 'react';

interface CompactMultiSelectProps {
  label?: ReactNode;
  placeholder?: string;
  data: { value: string; label: string }[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  /** Cuántas píldoras se muestran antes de resumir el resto (+N). */
  maxVisible?: number;
}

/**
 * MultiSelect compacto: muestra máximo `maxVisible` píldoras y resume el
 * resto como "+N", para que no desborde en pantallas angostas.
 * El desplegable usa checkboxes en ScrollArea (sin buscador: los catálogos
 * son pequeños).
 */
const CompactMultiSelect = ({
  label,
  placeholder = 'Selecciona…',
  data,
  value,
  onChange,
  disabled,
  maxVisible = 3,
}: CompactMultiSelectProps) => {
  const [opened, setOpened] = useState(false);

  const labelOf = (v: string) => data.find((d) => d.value === v)?.label ?? v;
  const visible = value.slice(0, maxVisible);
  const hiddenCount = value.length - visible.length;

  const toggle = (v: string) => {
    onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };

  return (
    <Stack gap={4}>
      {label}
      <Popover opened={opened} onChange={setOpened} position="bottom-start" width="target">
        <Popover.Target>
          <PillsInput
            onClick={() => !disabled && setOpened((o) => !o)}
            rightSection={<ChevronDown size={14} style={{ opacity: 0.5 }} />}
            disabled={disabled}
            styles={{ input: { cursor: disabled ? 'default' : 'pointer' } }}
          >
            <Pill.Group>
              {visible.map((v) => (
                <Pill key={v} withRemoveButton={false}>
                  <Text size="xs" truncate maw={140}>{labelOf(v)}</Text>
                </Pill>
              ))}
              {hiddenCount > 0 && (
                <Pill>
                  <Text size="xs" fw={600}>+{hiddenCount} más</Text>
                </Pill>
              )}
              {value.length === 0 && (
                <Text size="sm" c="dimmed" px={4}>{placeholder}</Text>
              )}
            </Pill.Group>
          </PillsInput>
        </Popover.Target>
        <Popover.Dropdown p={4}>
          <ScrollArea.Autosize mah={260} type="scroll">
            <Stack gap={2}>
              {data.map((opt) => {
                const selected = value.includes(opt.value);
                return (
                  <UnstyledButton
                    key={opt.value}
                    onClick={() => toggle(opt.value)}
                    px="xs"
                    py={6}
                    style={{ borderRadius: 'var(--mantine-radius-sm)' }}
                    className="compact-ms-option"
                    data-selected={selected || undefined}
                  >
                    <Group gap="xs" wrap="nowrap" justify="space-between">
                      <span
                        aria-hidden
                        style={{
                          width: 15,
                          height: 15,
                          flexShrink: 0,
                          borderRadius: 4,
                          border: selected ? 'none' : '1.5px solid var(--mantine-color-default-border)',
                          background: selected ? 'var(--brand)' : 'transparent',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {selected && <Check size={11} color="#fff" strokeWidth={3} />}
                      </span>
                      <Text size="sm" truncate style={{ flex: 1 }}>{opt.label}</Text>
                    </Group>
                  </UnstyledButton>
                );
              })}
            </Stack>
          </ScrollArea.Autosize>
          {value.length > 0 && (
            <UnstyledButton
              onClick={() => onChange([])}
              px="xs"
              py={6}
              mt={4}
              style={{ borderTop: '1px solid var(--mantine-color-default-border)', borderRadius: 0 }}
            >
              <Group gap={4}>
                <X size={12} />
                <Text size="xs" c="dimmed">Limpiar selección</Text>
              </Group>
            </UnstyledButton>
          )}
        </Popover.Dropdown>
      </Popover>
    </Stack>
  );
};

export default CompactMultiSelect;
