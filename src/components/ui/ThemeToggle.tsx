import { Menu, UnstyledButton, useMantineColorScheme, useComputedColorScheme } from '@mantine/core';
import { Moon, Sun, SunMoon } from 'lucide-react';

/**
 * Selector de tema (claro / oscuro / automático) — reutilizable en
 * navbar, auth y cualquier superficie fuera del AppLayout.
 */
const ThemeToggle = () => {
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme('light');
  const isDark = computed === 'dark';

  return (
    <Menu shadow="md" width={180} position="bottom-end">
      <Menu.Target>
        <UnstyledButton
          aria-label="Cambiar tema"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 34,
            height: 34,
            flexShrink: 0,
            borderRadius: 'var(--mantine-radius-md)',
            color: 'var(--mantine-color-dimmed)',
            border: '1px solid var(--mantine-color-default-border)',
            backgroundColor: 'transparent',
            transition: 'background-color 120ms ease, color 120ms ease, border-color 120ms ease',
          }}
          className="theme-toggle"
        >
          {isDark ? <Moon size={16} /> : <Sun size={16} />}
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item leftSection={<Sun size={16} />} onClick={() => setColorScheme('light')}>
          Claro
        </Menu.Item>
        <Menu.Item leftSection={<Moon size={16} />} onClick={() => setColorScheme('dark')}>
          Oscuro
        </Menu.Item>
        <Menu.Item leftSection={<SunMoon size={16} />} onClick={() => setColorScheme('auto')}>
          Automático
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
};

export default ThemeToggle;
