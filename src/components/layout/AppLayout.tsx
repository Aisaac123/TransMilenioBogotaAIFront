import { AppShell, Avatar, Burger, Center, Group, Menu, NavLink, ScrollArea, Text, ThemeIcon, UnstyledButton, useMantineColorScheme, useComputedColorScheme } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  LayoutDashboard,
  Database,
  Settings,
  BarChart3,
  History,
  FileText,
  RefreshCw,
  LogOut,
  Moon,
  Pencil,
  Route,
  Sun,
  User,
} from 'lucide-react';
import { NavLink as RouterNavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/context/useAuth';
import EditProfile from '../../auth/components/EditProfile';
import { useState } from 'react';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/data-management', label: 'Gestión de Datos', icon: Database },
  { to: '/optimization', label: 'Motor de Optimización', icon: Settings },
  { to: '/retrain', label: 'Reentrenar', icon: RefreshCw },
  { to: '/results', label: 'Resultados', icon: BarChart3 },
  { to: '/history', label: 'Historial', icon: History },
  { to: '/reports', label: 'Informes', icon: FileText },
];

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/data-management': 'Gestión de Datos',
  '/optimization': 'Motor de Optimización',
  '/retrain': 'Reentrenamiento',
  '/results': 'Resultados',
  '/history': 'Historial',
  '/reports': 'Informes',
};

const ThemeToggle = () => {
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme('light');
  const isDark = computed === 'dark';

  return (
    <Menu shadow="md" width={180} position="bottom-end">
      <Menu.Target>
        <UnstyledButton aria-label="Cambiar tema">
          {isDark ? <Moon size={20} /> : <Sun size={20} />}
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

const SunMoon = (props: { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={props.size ?? 24} height={props.size ?? 24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/><path d="M12 7v5l3 3"/></svg>
);

const UserMenu = () => {
  const { user, logout } = useAuth();
  const [editOpen, setEditOpen] = useState(false);

  if (!user) return null;

  return (
    <>
      <Menu shadow="md" width={220} position="bottom-end">
        <Menu.Target>
          <UnstyledButton>
            <Group gap="sm">
              <Avatar color="gray" radius="xl" size="md">
                <User size={16} />
              </Avatar>
              <Text size="sm" visibleFrom="sm" fw={500}>
                {user.name}
              </Text>
            </Group>
          </UnstyledButton>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>{user.username}</Menu.Label>
          <Menu.Divider />
          <Menu.Item leftSection={<Pencil size={16} />} onClick={() => setEditOpen(true)}>
            Editar perfil
          </Menu.Item>
          <Menu.Divider />
          <Menu.Item leftSection={<LogOut size={16} />} color="red" onClick={logout}>
            Cerrar sesión
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
      {editOpen && <EditProfile onClose={() => setEditOpen(false)} />}
    </>
  );
};

const AppLayout = () => {
  const [opened, { toggle, close }] = useDisclosure();
  const location = useLocation();
  const pageTitle = pageTitles[location.pathname] ?? 'TransMind DSS';

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 260, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header
        style={{
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          backgroundColor: 'color-mix(in srgb, var(--mantine-color-body) 72%, transparent)',
          borderBottom: '1px solid var(--mantine-color-default-border)',
        }}
      >
        <Group h="100%" px="md" justify="space-between">
          <Group gap="sm">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <ThemeIcon variant="light" radius="md" size="lg">
              <Route size={18} />
            </ThemeIcon>
            <Text fw={800} size="lg" ff="Space Grotesk, Inter, sans-serif" style={{ letterSpacing: '-0.02em' }}>
              TransMind
            </Text>
            <Text c="dimmed" size="sm" visibleFrom="sm" fw={500}>
              {pageTitle}
            </Text>
          </Group>
          <Group gap="sm">
            <ThemeToggle />
            <UserMenu />
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="xs">
        <ScrollArea h="100%">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              component={RouterNavLink}
              to={item.to}
              label={item.label}
              leftSection={<item.icon size={18} />}
              active={location.pathname === item.to}
              onClick={close}
              variant="subtle"
              mod={{ active: location.pathname === item.to }}
              styles={location.pathname === item.to ? { section: { color: 'var(--mantine-color-text)' } } : undefined}
            />
          ))}
          <Center mt="lg" visibleFrom="sm">
            <Text size="xs" c="dimmed" ta="center" maw={180}>
              Sistema de Soporte a Decisiones
            </Text>
          </Center>
        </ScrollArea>
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
};

export default AppLayout;
