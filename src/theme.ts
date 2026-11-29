import { createTheme } from '@mantine/core';

export const theme = createTheme({
  primaryColor: 'gray',
  primaryShade: { light: 8, dark: 1 },
  fontFamily: 'Quicksand, system-ui, sans-serif',
  headings: {
    fontFamily: 'Quicksand, system-ui, sans-serif',
    fontWeight: '700',
  },
  defaultRadius: 'md',
  components: {
    Card: {
      defaultProps: { withBorder: true, radius: 'md', padding: 'lg' },
    },
    Paper: {
      defaultProps: { radius: 'md' },
    },
    Button: {
      defaultProps: { radius: 'md' },
    },
    Badge: {
      defaultProps: { radius: 'sm', variant: 'light' },
    },
  },
});
