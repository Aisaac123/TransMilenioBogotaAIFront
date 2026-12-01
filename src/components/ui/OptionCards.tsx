import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

export interface OptionCardItem<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: ReactNode;
}

interface OptionCardsProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: OptionCardItem<T>[];
  disabled?: boolean;
}

const SPRING = { type: 'spring', stiffness: 500, damping: 35 } as const;

/**
 * Selector de opciones como tarjetas seleccionables (patrón Linear/
 * Vercel): cada opción muestra icono + título + descripción; la activa
 * lleva borde esmeralda, tinte suave y check animado.
 */
const OptionCards = <T extends string>({
  value,
  onChange,
  options,
  disabled,
}: OptionCardsProps<T>) => (
  <div
    className="option-cards"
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
          className="option-card"
          data-active={active}
          onClick={() => onChange(opt.value)}
          whileTap={{ scale: 0.985 }}
          transition={SPRING}
        >
          {active && (
            <motion.span
              className="option-card-check"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={SPRING}
            >
              <Check size={11} strokeWidth={3.5} />
            </motion.span>
          )}
          {opt.icon && <span className="option-card-icon">{opt.icon}</span>}
          <span className="option-card-title">{opt.label}</span>
          {opt.description && (
            <span className="option-card-desc">{opt.description}</span>
          )}
        </motion.button>
      );
    })}
  </div>
);

export default OptionCards;
