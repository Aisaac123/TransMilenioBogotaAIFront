import { useEffect } from 'react';
import { AppShell, Avatar, Box, Burger, Group, Menu, NavLink, ScrollArea, Text, ThemeIcon, Tooltip, UnstyledButton, useMantineColorScheme, useComputedColorScheme } from '@mantine/core';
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
  PanelLeftClose,
  PanelLeftOpen,
  ChevronsUpDown,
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
          <UnstyledButton className="profile-card">
            <span className="profile-avatar">
              <Avatar
                radius="xl"
                size={36}
                styles={{
                  root: {
                    background: 'linear-gradient(135deg, var(--brand) 0%, color-mix(in srgb, var(--brand) 60%, #000) 100%)',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: 13,
                  },
                }}
              >
                {user.name?.charAt(0).toUpperCase()}
              </Avatar>
            </span>
            <div style={{ minWidth: 0, flex: 1, textAlign: 'left' }}>
              <Text size="sm" fw={600} truncate style={{ lineHeight: 1.2 }}>
                {user.name}
              </Text>
              <Text size="xs" c="dimmed" truncate style={{ lineHeight: 1.2 }}>
                {user.username}
              </Text>
            </div>
            <ChevronsUpDown size={15} style={{ color: 'var(--mantine-color-dimmed)', flexShrink: 0 }} />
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

const NAV_COLLAPSED_KEY = 'dss-nav-collapsed';

const AppLayout = () => {
  const [opened, { toggle, close }] = useDisclosure();
  const { logout, user } = useAuth();
  const [navCollapsed, setNavCollapsed] = useState(
    () => localStorage.getItem(NAV_COLLAPSED_KEY) === '1'
  );
  const location = useLocation();
  const pageTitle = pageTitles[location.pathname] ?? 'TransMind DSS';
  usePageBackdrop(location.pathname);

  useEffect(() => {
    localStorage.setItem(NAV_COLLAPSED_KEY, navCollapsed ? '1' : '0');
  }, [navCollapsed]);

  const railItems = [
    { to: '/dashboard', label: 'Vista general', icon: LayoutDashboard },
    ...navItems,
  ];

  const collapseButton = (
    <UnstyledButton
      className="collapse-toggle"
      aria-label={navCollapsed ? 'Expandir menú' : 'Colapsar menú'}
      onClick={() => setNavCollapsed((c) => !c)}
      visibleFrom="sm"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 32,
        height: 32,
        borderRadius: 'var(--mantine-radius-md)',
        color: 'var(--mantine-color-dimmed)',
        border: '1px solid var(--mantine-color-default-border)',
      }}
    >
      {navCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
    </UnstyledButton>
  );

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: navCollapsed ? 72 : 264,
        breakpoint: 'sm',
        collapsed: { mobile: !opened },
      }}
      padding="lg"
    >
      <AppShell.Header
        className="app-header"
        style={{
          backdropFilter: 'blur(16px) saturate(1.2)',
          WebkitBackdropFilter: 'blur(16px) saturate(1.2)',
          backgroundColor: 'color-mix(in srgb, var(--mantine-color-body) 72%, transparent)',
        }}
      >
        <Group h="100%" px="lg" justify="space-between">
          <Group gap="sm">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            {collapseButton}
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
        p={navCollapsed ? 'sm' : 'md'}
        className="app-navbar"
        style={{
          backgroundColor: 'var(--mantine-color-default)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {navCollapsed ? (
          <div className="nav-rail">
            <Tooltip label="TransMind DSS" position="right">
              <UnstyledButton
                component={RouterNavLink}
                to="/dashboard"
                aria-label="Ir al dashboard"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: 'var(--brand-soft)',
                  color: 'var(--brand)',
                  marginBottom: 8,
                }}
              >
                <Route size={20} />
              </UnstyledButton>
            </Tooltip>
            <div className="nav-rail-divider" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, overflowY: 'auto', width: '100%' }}>
              {railItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Tooltip key={item.to} label={item.label} position="right" withArrow>
                    <UnstyledButton
                      component={RouterNavLink}
                      to={item.to}
                      className="nav-rail-item"
                      data-active={active}
                      aria-label={item.label}
                      aria-current={active ? 'page' : undefined}
                      onClick={close}
                    >
                      <span className="navlink-icon">
                        <Icon size={18} />
                      </span>
                    </UnstyledButton>
                  </Tooltip>
                );
              })}
            </div>
            {user && (
              <Tooltip label={user.name} position="right">
                <Avatar
                  radius="xl"
                  size={34}
                  style={{
                    background: 'linear-gradient(135deg, var(--brand) 0%, color-mix(in srgb, var(--brand) 60%, #000) 100%)',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: 12,
                    marginBottom: 4,
                  }}
                >
                  {user.name?.charAt(0).toUpperCase()}
                </Avatar>
              </Tooltip>
            )}
            <Tooltip label="Cerrar sesión" position="right">
              <UnstyledButton
                className="nav-rail-item"
                aria-label="Cerrar sesión"
                onClick={logout}
                style={{ color: 'var(--mantine-color-dimmed)' }}
              >
                <span className="navlink-icon">
                  <LogOut size={18} />
                </span>
              </UnstyledButton>
            </Tooltip>
          </div>
        ) : (
          <>
            <NavbarBrand />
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
            <div style={{ paddingTop: 'var(--mantine-spacing-sm)' }}>
              <Group gap="xs" wrap="nowrap" align="center">
                <Box hiddenFrom="sm">
                  <ThemeToggle />
                </Box>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <UserMenu />
                </div>
              </Group>
            </div>
          </>
        )}
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
};

export default AppLayout;
