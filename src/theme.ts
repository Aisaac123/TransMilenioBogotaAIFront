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
    // Acento TransMilenio — usar con contención (estados activos/vivos)
    brand: [
      '#fff5f4',
      '#ffe6e4',
      '#ffcfc9',
      '#ffa99f',
      '#ff7f70',
      '#ff5f52',
      '#f04438',
      '#c93327',
      '#9c2a20',
      '#701d16',
    ],
  },
  black: '#0a0a0b',
  white: '#fafafa',
});
