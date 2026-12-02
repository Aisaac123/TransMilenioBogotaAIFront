import { NavLink, ScrollArea, Text } from '@mantine/core';
import { LayoutDashboard } from 'lucide-react';
import { NavLink as RouterNavLink, useLocation } from 'react-router-dom';
import { navItems } from './navConfig';
import NavbarBrand from './NavbarBrand';
import UserMenu from './UserMenu';

const navIcon = (Icon: typeof LayoutDashboard) => (
  <span className="navlink-icon">
    <Icon size={16} />
  </span>
);

/** Navbar expandida: marca, enlaces con stagger y tarjeta de usuario. */
const AppNavbar = ({ onNavigate }: { onNavigate: () => void }) => {
  const location = useLocation();

  return (
    <>
      <NavbarBrand />
      <ScrollArea style={{ flex: 1 }} offsetScrollbars>
        <NavLink
          component={RouterNavLink}
          to="/dashboard"
          label="Vista general"
          leftSection={navIcon(LayoutDashboard)}
          active={location.pathname === '/dashboard'}
          onClick={onNavigate}
          mb={4}
          style={{ animationDelay: '30ms' }}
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
        {navItems.map((item, index) => (
          <NavLink
            key={item.to}
            component={RouterNavLink}
            to={item.to}
            label={item.label}
            leftSection={navIcon(item.icon)}
            active={location.pathname === item.to}
            onClick={onNavigate}
            variant="subtle"
            mod={{ active: location.pathname === item.to }}
            mb={2}
            style={{ animationDelay: `${60 + index * 25}ms` }}
          />
        ))}
      </ScrollArea>
      <div style={{ paddingTop: 'var(--mantine-spacing-sm)' }}>
        <UserMenu />
      </div>
    </>
  );
};

export default AppNavbar;
