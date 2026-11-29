import { createTheme } from '@mantine/core';

// NOTA: en Mantine v9 el API `styles` solo admite propiedades planas (van a
// `style` inline); los selectores anidados (&:hover, [data-active], th, td)
// viven en index.css usando las clases globales de Mantine.
export const theme = createTheme({
  primaryColor: 'gray',
  primaryShade: { light: 8, dark: 0 },
  // Texto automático negro/blanco según luminancia: evita botones filled
  // con texto blanco sobre fondo blanco en modo oscuro.
  autoContrast: true,
  fontFamily: 'Inter, system-ui, sans-serif',
  headings: {
    fontFamily: 'Space Grotesk, Inter, system-ui, sans-serif',
    fontWeight: '600',
  },
  defaultRadius: 'md',
  cursorType: 'pointer',
  components: {
    Card: {
      defaultProps: { withBorder: true, radius: 'lg', padding: 'lg' },
    },
    Paper: {
      defaultProps: { radius: 'lg' },
    },
    Button: {
      defaultProps: { radius: 'md' },
    },
    Badge: {
      defaultProps: { radius: 'sm', variant: 'light' },
    },
    SegmentedControl: {
      styles: {
        root: {
          backgroundColor: 'var(--mantine-color-default-hover)',
          border: '1px solid var(--mantine-color-default-border)',
        },
      },
    },
    Table: {
      defaultProps: { striped: true, highlightOnHover: true },
    },
    Modal: {
      defaultProps: { radius: 'lg' },
    },
    AppShell: {
      styles: {
        navbar: {
          backgroundColor:
            'color-mix(in srgb, var(--mantine-color-body) 55%, var(--mantine-color-default))',
          borderRight: '1px solid var(--mantine-color-default-border)',
        },
      },
    },
    TextInput: {
      styles: { input: { fontWeight: 500 } },
    },
    NumberInput: {
      styles: { input: { fontWeight: 500 } },
    },
    Select: {
      styles: { input: { fontWeight: 500 } },
    },
  },
});
