import { createTheme } from '@mantine/core';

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
      styles: {
        root: {
          transition: 'border-color 150ms ease, transform 150ms ease, box-shadow 150ms ease',
          '&:hover': {
            borderColor: 'color-mix(in srgb, var(--mantine-color-dimmed) 30%, transparent)',
          },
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
          transition: 'transform 120ms ease, box-shadow 120ms ease, background-color 120ms ease, color 120ms ease',
          '&:active': { transform: 'translateY(0.5px)' },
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
      styles: {
        table: { borderCollapse: 'separate', borderSpacing: 0 },
        th: {
          textTransform: 'uppercase',
          fontSize: '0.6875rem',
          letterSpacing: '0.08em',
          fontWeight: 700,
          color: 'var(--mantine-color-dimmed)',
          borderBottom: '1px solid var(--mantine-color-default-border)',
        },
        td: {
          borderBottom: '1px solid color-mix(in srgb, var(--mantine-color-default-border) 55%, transparent)',
        },
      },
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
            boxShadow: 'inset 2px 0 0 var(--mantine-color-text)',
          },
        },
      },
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
      styles: {
        input: {
          fontWeight: 500,
        },
      },
    },
    NumberInput: {
      styles: {
        input: {
          fontWeight: 500,
        },
      },
    },
    Select: {
      styles: {
        input: {
          fontWeight: 500,
        },
      },
    },
    Progress: {
      styles: {
        root: {
          backgroundColor: 'var(--mantine-color-default-hover)',
        },
      },
    },
  },
});
