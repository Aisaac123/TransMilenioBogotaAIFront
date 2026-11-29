import { createTheme, defaultVariantColorsResolver } from '@mantine/core';

/**
 * Dark-first theme, neutral grayscale (Monochrome / "Paper & Ink").
 * Near-black surfaces, hairline borders, inverted filled buttons for
 * maximum contrast (autoContrast-friendly). Flat, restrained, editorial.
 */
export const theme = createTheme({
  primaryColor: 'gray',
  primaryShade: { light: 9, dark: 0 },
  autoContrast: true,
  variantColorResolver: (input) => {
    const { color, variant } = input;
    const isPrimary = color === 'gray' || color === 'primary' || !color;
    if (isPrimary && variant === 'filled') {
      return {
        background: 'var(--mantine-color-text)',
        hover: 'var(--mantine-color-dimmed)',
        color: 'var(--mantine-color-body)',
        border: '1px solid transparent',
      };
    }
    return defaultVariantColorsResolver(input);
  },
  defaultRadius: 'md',
  fontFamily:
    "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  headings: {
    fontFamily: "'Space Grotesk', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    fontWeight: '600',
  },
  colors: {
    // Escalas cálidas (piedra/tinta) — sustituyen los grises fríos de
    // Mantine para que TODAS las variantes (light/outline/subtle/hover)
    // hereden la paleta ink & bone en vez de zinc azulado.
    gray: [
      '#faf9f7',
      '#f3f1ec',
      '#e9e6de',
      '#d8d4c9',
      '#bfbab0',
      '#9a9484',
      '#7d7668',
      '#5f5a4f',
      '#423e36',
      '#2b2822',
    ],
    dark: [
      '#f2efe8',
      '#d8d3c6',
      '#b3ac9c',
      '#8d8674',
      '#6a6455',
      '#4e493d',
      '#37342b',
      '#26231d',
      '#1a1813',
      '#100e0b',
    ],
    // Acento esmeralda — usar con contención (estados activos/vivos)
    brand: [
      '#ecfdf5',
      '#d1fae5',
      '#a7f3d0',
      '#6ee7b7',
      '#34d399',
      '#10b981',
      '#059669',
      '#047857',
      '#065f46',
      '#064e3b',
    ],
  },
  black: '#0a0a0b',
  white: '#fafafa',
});
