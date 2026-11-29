import { motion } from 'motion/react';
import { useId, type ReactNode } from 'react';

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

const SPRING = { type: 'spring', stiffness: 500, damping: 38 } as const;

/**
 * Selector segmentado con indicador deslizante (motion layoutId) —
 * el mismo patrón de Linear/Vercel para segmented controls.
 */
const PillToggle = <T extends string>({
  value,
  onChange,
  options,
  disabled,
  fullWidth,
}: PillToggleProps<T>) => {
  const indicatorId = useId();

  return (
    <div
      className="pill-toggle-track"
      style={{
        width: fullWidth ? '100%' : undefined,
        opacity: disabled ? 0.55 : 1,
        pointerEvents: disabled ? 'none' : undefined,
      }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <motion.button
            key={opt.value}
            type="button"
            className="pill-toggle-option"
            data-active={active}
            onClick={() => onChange(opt.value)}
            disabled={disabled}
            whileTap={{ scale: 0.97 }}
            transition={SPRING}
            style={{ flex: fullWidth ? 1 : undefined }}
          >
            {active && (
              <motion.span
                layoutId={`${indicatorId}-pill`}
                className="pill-toggle-indicator"
                transition={SPRING}
              />
            )}
            {opt.icon}
            <span>{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
};

export default PillToggle;
