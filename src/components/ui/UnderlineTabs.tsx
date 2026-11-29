import { motion } from 'motion/react';
import { useId, type ReactNode } from 'react';

export interface UnderlineTabOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

interface UnderlineTabsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: UnderlineTabOption<T>[];
  disabled?: boolean;
  /** Sangra hasta los bordes de la card padre (usa --card-padding de Mantine) */
  bleed?: boolean;
}

const SPRING = { type: 'spring', stiffness: 500, damping: 40 } as const;

/**
 * Tabs con subrayado deslizante (motion layoutId) — patrón de
 * Linear/Vercel para selectores primarios de página.
 */
const UnderlineTabs = <T extends string>({
  value,
  onChange,
  options,
  disabled,
  bleed,
}: UnderlineTabsProps<T>) => {
  const indicatorId = useId();

  return (
    <div
      className="underline-tabs"
      data-bleed={bleed || undefined}
      role="tablist"
      style={{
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
            role="tab"
            aria-selected={active}
            className="underline-tabs-option"
            data-active={active}
            onClick={() => onChange(opt.value)}
            whileTap={{ scale: 0.98 }}
            transition={SPRING}
          >
            {active && (
              <motion.span
                layoutId={`${indicatorId}-ut`}
                className="underline-tabs-indicator"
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

export default UnderlineTabs;
