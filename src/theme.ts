import { createTheme } from '@mantine/core';

export const theme = createTheme({
  primaryColor: 'gray',
  primaryShade: { light: 8, dark: 0 },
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
      styles: {
        root: {
          transition: 'border-color 150ms ease, transform 150ms ease',
        },
      },
    },
    Paper: {
      defaultProps: { radius: 'lg' },
    },
    Button: {
      defaultProps: { radius: 'md' },
      styles: {
        root: {
          fontWeight: 600,
          letterSpacing: '-0.01em',
          transition: 'transform 120ms ease, box-shadow 120ms ease',
        },
      },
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
    NavLink: {
      styles: {
        root: {
          borderRadius: 'var(--mantine-radius-md)',
          fontWeight: 500,
          transition: 'background-color 120ms ease, color 120ms ease',
          '&[data-active]': {
            backgroundColor: 'var(--mantine-color-default-hover)',
            color: 'var(--mantine-color-text)',
            fontWeight: 600,
          },
        },
      },
    },
    TextInput: {
      styles: {
        input: {
          fontWeight: 500,
        },
      },
    },
  },
});
