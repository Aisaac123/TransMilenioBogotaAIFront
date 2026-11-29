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
    gray: [
      '#f4f4f5',
      '#e4e4e7',
      '#d4d4d8',
      '#a1a1aa',
      '#71717a',
      '#52525b',
      '#3f3f46',
      '#27272a',
      '#18181b',
      '#0c0c0e',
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
