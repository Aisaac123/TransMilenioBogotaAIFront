import { useComputedColorScheme } from '@mantine/core';

export interface ChartTheme {
  isDark: boolean;
  /** Ticks y labels de ejes. */
  axisColor: string;
  /** Líneas de la grilla cartesianas. */
  gridColor: string;
  /** Color de marca (esmeralda del tema). */
  brand: string;
  /** Series secundarias / dominadas. */
  dimmed: string;
  /** Superficie del tooltip. */
  tooltipBg: string;
  /** Fondo de tarjeta/gráfica (para bandas min-max). */
  surface: string;
  tooltipBorder: string;
  tooltipShadow: string;
  /** Relleno sutil del cursor en hover. */
  cursorFill: string;
  /** Color del texto de leyenda. */
  legendColor: string;
}

/**
 * Paleta de gráficos (recharts) derivada del esquema claro/oscuro.
 * Única fuente para que todos los charts hablen el mismo idioma visual
 * que el resto de la app (ink & bone + acento esmeralda).
 */
export const useChartTheme = (): ChartTheme => {
  const isDark = useComputedColorScheme('light') === 'dark';

  return {
    isDark,
    axisColor: isDark ? '#8f8f9a' : '#52525b',
    gridColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)',
    brand: isDark ? '#34d399' : '#059669',
    // En oscuro el gris debe ser claramente más claro que la superficie
    // (#14120e) para que las series "dominadas" no desaparezcan.
    dimmed: isDark ? '#9a9484' : '#a8a294',
    tooltipBg: isDark ? '#14120e' : '#ffffff',
    surface: isDark ? '#14120e' : '#ffffff',
    tooltipBorder: isDark ? 'rgba(242,239,232,0.1)' : 'rgba(28,25,23,0.1)',
    tooltipShadow: isDark
      ? '0 16px 48px -16px rgba(0,0,0,0.7)'
      : '0 14px 34px -20px rgba(24,22,18,0.2)',
    cursorFill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
    legendColor: 'var(--mantine-color-dimmed)',
  };
};
