import { useEffect } from 'react';
import { AppShell, Avatar, Box, Burger, Group, Menu, NavLink, ScrollArea, Text, ThemeIcon, UnstyledButton, useMantineColorScheme, useComputedColorScheme } from '@mantine/core';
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
  ChevronsLeft,
  ChevronsRight,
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

/** Fija data-page en <body> para que el fondo ambiental varíe por ruta. */
const usePageBackdrop = (pathname: string) => {
  useEffect(() => {
    const page = pathname.split('/')[1] || 'dashboard';
    document.body.dataset.page = page;
    return () => {
      delete document.body.dataset.page;
    };
  }, [pathname]);
};

const ThemeToggle = () => {
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme('light');
  const isDark = computed === 'dark';

  return (
    <Menu shadow="md" width={180} position="right-start">
      <Menu.Target>
        <UnstyledButton
          aria-label="Cambiar tema"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 34,
            height: 34,
            borderRadius: 'var(--mantine-radius-md)',
            color: 'var(--mantine-color-dimmed)',
            border: '1px solid var(--mantine-color-default-border)',
            transition: 'background-color 120ms ease, color 120ms ease, border-color 120ms ease',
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

const UserMenu = () => {
  const { user, logout } = useAuth();
  const [editOpen, setEditOpen] = useState(false);

  if (!user) return null;

  return (
    <>
      <Menu shadow="md" width={220} position="top-start">
        <Menu.Target>
          <UnstyledButton
            w="100%"
            p={8}
            style={{
              borderRadius: 'var(--mantine-radius-lg)',
              border: '1px solid var(--mantine-color-default-border)',
              transition: 'background-color 120ms ease, border-color 120ms ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--mantine-color-default-hover)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <Group gap="sm" wrap="nowrap">
              <Avatar
                variant="light"
                radius="xl"
                size="sm"
                style={{
                  backgroundColor: 'var(--brand-soft)',
                  color: 'var(--brand)',
                }}
              >
                <User size={14} />
              </Avatar>
              <div style={{ minWidth: 0, flex: 1 }}>
                <Text size="sm" fw={600} truncate>
                  {user.name}
                </Text>
                <Text size="xs" c="dimmed" truncate>
                  {user.username}
                </Text>
              </div>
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

const navIcon = (Icon: typeof Database) => (
  <span className="navlink-icon">
    <Icon size={16} />
  </span>
);

const AppLayout = () => {
  const [opened, { toggle, close }] = useDisclosure();
  const [navCollapsed, setNavCollapsed] = useState(false);
  const location = useLocation();
  const pageTitle = pageTitles[location.pathname] ?? 'TransMind DSS';
  usePageBackdrop(location.pathname);

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: navCollapsed ? 76 : 264,
        breakpoint: 'sm',
        collapsed: { mobile: !opened },
      }}
      padding="lg"
    >
      <AppShell.Header
        style={{
          backdropFilter: 'blur(16px) saturate(1.2)',
          WebkitBackdropFilter: 'blur(16px) saturate(1.2)',
          backgroundColor: 'color-mix(in srgb, var(--mantine-color-body) 72%, transparent)',
          borderBottom: '1px solid var(--mantine-color-default-border)',
        }}
      >
        <Group h="100%" px="lg" justify="space-between">
          <Group gap="sm">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Text
              size="sm"
              c="dimmed"
              fw={600}
              tt="uppercase"
              visibleFrom="sm"
              style={{ letterSpacing: '0.1em' }}
            >
              {pageTitle}
            </Text>
          </Group>
          <Group gap="sm">
            <Box visibleFrom="sm">
              <ThemeToggle />
            </Box>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar
        p="sm"
        className={navCollapsed ? 'navbar-collapsed' : undefined}
        style={{
          backgroundColor: 'var(--mantine-color-default)',
          borderRight: '1px solid var(--mantine-color-default-border)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Group justify={navCollapsed ? 'center' : 'space-between'} wrap="nowrap" px={navCollapsed ? 0 : 'sm'}>
          {!navCollapsed && <NavbarBrand />}
          <UnstyledButton
            className="collapse-toggle"
            aria-label={navCollapsed ? 'Expandir menú' : 'Colapsar menú'}
            onClick={() => setNavCollapsed((c) => !c)}
            visibleFrom="sm"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 30,
              height: 30,
              borderRadius: 'var(--mantine-radius-md)',
              color: 'var(--mantine-color-dimmed)',
              border: '1px solid var(--mantine-color-default-border)',
            }}
          >
            {navCollapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
          </UnstyledButton>
        </Group>
        <ScrollArea style={{ flex: 1 }} offsetScrollbars>
          <NavLink
            component={RouterNavLink}
            to="/dashboard"
            label="Vista general"
            leftSection={navIcon(LayoutDashboard)}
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
            pt="lg"
            pb={6}
            className="nav-section-label"
            style={{ letterSpacing: '0.1em' }}
          >
            Navegación
          </Text>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              component={RouterNavLink}
              to={item.to}
              label={item.label}
              leftSection={navIcon(item.icon)}
              active={location.pathname === item.to}
              onClick={close}
              variant="subtle"
              mod={{ active: location.pathname === item.to }}
              mb={2}
            />
          ))}
        </ScrollArea>
        <div className="navbar-footer-text" style={{ paddingTop: 'var(--mantine-spacing-sm)' }}>
          <Group gap="xs" wrap="nowrap" align="center" justify={navCollapsed ? 'center' : 'flex-start'}>
            <Box hiddenFrom="sm">
              <ThemeToggle />
            </Box>
            {!navCollapsed && (
              <div style={{ flex: 1, minWidth: 0 }}>
                <UserMenu />
              </div>
            )}
          </Group>
        </div>
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
};

export default AppLayout;
