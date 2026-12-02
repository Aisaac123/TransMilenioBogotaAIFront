import { useEffect, useState } from 'react';
import { AppShell, Burger, Group, Text, UnstyledButton } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Outlet, useLocation } from 'react-router-dom';
import RouteBackdrop from '../ui/RouteBackdrop';
import AppNavbar from './AppNavbar';
import NavRail from './NavRail';
import { NAV_COLLAPSED_KEY, pageTitles, usePageBackdrop } from './navConfig';

const AppLayout = () => {
  const [opened, { toggle, close }] = useDisclosure();
  const [navCollapsed, setNavCollapsed] = useState(
    () => localStorage.getItem(NAV_COLLAPSED_KEY) === '1'
  );
  const location = useLocation();
  // Rutas parametrizadas (/results/:id, /pareto/:id) resuelven por prefijo.
  const pageTitle =
    pageTitles[location.pathname] ??
    pageTitles[`/${location.pathname.split('/')[1]}`] ??
    'TransMind DSS';
  usePageBackdrop(location.pathname);

  useEffect(() => {
    localStorage.setItem(NAV_COLLAPSED_KEY, navCollapsed ? '1' : '0');
  }, [navCollapsed]);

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
    <>
      <RouteBackdrop />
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
          <NavRail onNavigate={close} />
        ) : (
          <AppNavbar onNavigate={close} />
        )}
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
      </AppShell>
    </>
  );
};

export default AppLayout;
