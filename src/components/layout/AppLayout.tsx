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
  SunMoon,
  User,
} from 'lucide-react';
import { NavLink as RouterNavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/context/useAuth';
import EditProfile from '../../auth/components/EditProfile';
import { useState } from 'react';

const navItems = [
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
        <UnstyledButton
          aria-label="Cambiar tema"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 36,
            height: 36,
            borderRadius: 'var(--mantine-radius-md)',
            color: 'var(--mantine-color-dimmed)',
            transition: 'background-color 120ms ease, color 120ms ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--mantine-color-default-hover)';
            e.currentTarget.style.color = 'var(--mantine-color-text)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.color = 'var(--mantine-color-dimmed)';
          }}
        >
          {isDark ? <Moon size={18} /> : <Sun size={18} />}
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

const UserMenu = () => {
  const { user, logout } = useAuth();
  const [editOpen, setEditOpen] = useState(false);

  if (!user) return null;

  return (
    <>
      <Menu shadow="md" width={220} position="bottom-end">
        <Menu.Target>
          <UnstyledButton
            style={{
              borderRadius: 'var(--mantine-radius-md)',
              padding: '4px 8px',
              transition: 'background-color 120ms ease',
            }}
          >
            <Group gap="sm" wrap="nowrap">
              <Avatar variant="light" radius="xl" size="md">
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

const NavbarBrand = () => (
  <Group gap="sm" px="sm" py="sm" wrap="nowrap">
    <ThemeIcon variant="light" radius="md" size="lg">
      <Route size={18} />
    </ThemeIcon>
    <div>
      <Text fw={800} size="md" ff="Space Grotesk, Inter, sans-serif" style={{ letterSpacing: '-0.02em', lineHeight: 1.1 }}>
        TransMind
      </Text>
      <Text size="xs" c="dimmed" fw={500}>
        DSS · Bogotá
      </Text>
    </div>
  </Group>
);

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
          backgroundColor: 'color-mix(in srgb, var(--mantine-color-body) 70%, transparent)',
          borderBottom: '1px solid var(--mantine-color-default-border)',
        }}
      >
        <Group h="100%" px="md" justify="space-between">
          <Group gap="sm">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Text
              size="sm"
              c="dimmed"
              fw={600}
              tt="uppercase"
              visibleFrom="sm"
              style={{ letterSpacing: '0.08em' }}
            >
              {pageTitle}
            </Text>
          </Group>
          <Group gap="sm">
            <ThemeToggle />
            <UserMenu />
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar
        p="xs"
        style={{
          backgroundColor: 'var(--mantine-color-default)',
          borderRight: '1px solid var(--mantine-color-default-border)',
        }}
      >
        <NavbarBrand />
        <ScrollArea h="100%" offsetScrollbars>
          <NavLink
            component={RouterNavLink}
            to="/dashboard"
            label="Vista general"
            description="Resumen del sistema"
            leftSection={<LayoutDashboard size={18} />}
            active={location.pathname === '/dashboard'}
            onClick={close}
            mb={4}
          />
          <Text
            size="xs"
            c="dimmed"
            tt="uppercase"
            fw={700}
            px="sm"
            pt="md"
            pb={4}
            style={{ letterSpacing: '0.08em' }}
          >
            Navegación
          </Text>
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
