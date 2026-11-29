import { UnstyledButton } from '@mantine/core';
import type { ReactNode } from 'react';

export interface PillToggleOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface PillToggleProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: PillToggleOption<T>[];
  disabled?: boolean;
  fullWidth?: boolean;
}

/**
 * Selector segmentado propio: píldora contenedora con indicador activo
 * invertido (claro/oscuro) — consistente con los botones filled.
 */
const PillToggle = <T extends string>({
  value,
  onChange,
  options,
  disabled,
  fullWidth,
}: PillToggleProps<T>) => (
  <div
    style={{
      display: 'inline-flex',
      justifyContent: 'center',
      gap: 4,
      padding: 4,
      borderRadius: 'var(--mantine-radius-lg)',
      backgroundColor: 'var(--mantine-color-default-hover)',
      border: '1px solid var(--mantine-color-default-border)',
      width: fullWidth ? '100%' : undefined,
      opacity: disabled ? 0.55 : 1,
      pointerEvents: disabled ? 'none' : undefined,
      transition: 'border-color 150ms ease',
    }}
  >
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <UnstyledButton
          key={opt.value}
          onClick={() => onChange(opt.value)}
          style={{
            flex: fullWidth ? 1 : undefined,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '9px 18px',
            borderRadius: 'calc(var(--mantine-radius-lg) - 4px)',
            fontSize: 'var(--mantine-font-size-sm)',
            fontWeight: 600,
            letterSpacing: '-0.01em',
            color: active ? 'var(--mantine-color-body)' : 'var(--mantine-color-dimmed)',
            backgroundColor: active ? 'var(--mantine-color-text)' : 'transparent',
            transition: 'background-color 150ms ease, color 150ms ease, box-shadow 150ms ease',
            boxShadow: active ? '0 1px 3px rgba(0,0,0,0.25)' : 'none',
            whiteSpace: 'nowrap',
          }}
        >
          {opt.icon}
          {opt.label}
        </UnstyledButton>
      );
    })}
  </div>
);

export default PillToggle;
