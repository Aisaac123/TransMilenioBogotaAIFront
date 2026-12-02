import { Group, Text, ThemeIcon } from '@mantine/core';
import { Route } from 'lucide-react';

const NavbarBrand = () => (
  <Group gap="sm" px="sm" py="sm" wrap="nowrap">
    <ThemeIcon
      variant="light"
      radius="md"
      size="lg"
      style={{
        backgroundColor: 'var(--brand-soft)',
        color: 'var(--brand)',
      }}
    >
      <Route size={18} />
    </ThemeIcon>
    <div className="navbar-brand-text">
      <Text fw={800} size="md" ff="Space Grotesk, Inter, sans-serif" style={{ letterSpacing: '-0.02em', lineHeight: 1.1 }}>
        TransMind
      </Text>
      <Text size="xs" c="dimmed" fw={500} tt="uppercase" style={{ letterSpacing: '0.1em' }}>
        DSS · Bogotá
      </Text>
    </div>
  </Group>
);

export default NavbarBrand;
