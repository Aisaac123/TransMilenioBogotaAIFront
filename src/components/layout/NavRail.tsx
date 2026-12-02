import { Avatar, Tooltip, UnstyledButton, useMantineColorScheme, useComputedColorScheme } from '@mantine/core';
import { LayoutDashboard, LogOut, Moon, Route, Sun } from 'lucide-react';
import { NavLink as RouterNavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/context/useAuth';
import { navItems } from './navConfig';

const railItems = [
  { to: '/dashboard', label: 'Vista general', icon: LayoutDashboard },
  ...navItems,
];

/** Navbar colapsada a riel de iconos con tooltips. */
const NavRail = ({ onNavigate }: { onNavigate: () => void }) => {
  const { user, logout } = useAuth();
  const { setColorScheme } = useMantineColorScheme();
  const computedScheme = useComputedColorScheme('light');
  const isDark = computedScheme === 'dark';
  const location = useLocation();

  return (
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
                onClick={onNavigate}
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
          <span className="nav-rail-avatar">
            <Avatar
              radius="xl"
              size={34}
              style={{
                background: 'linear-gradient(135deg, var(--brand) 0%, color-mix(in srgb, var(--brand) 60%, #000) 100%)',
                color: '#fff',
                fontWeight: 700,
                fontSize: 12,
              }}
            >
              {user.name?.charAt(0).toUpperCase()}
            </Avatar>
          </span>
        </Tooltip>
      )}
      <Tooltip label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'} position="right">
        <UnstyledButton
          className="nav-rail-item"
          aria-label="Cambiar tema"
          onClick={() => setColorScheme(isDark ? 'light' : 'dark')}
        >
          <span className="navlink-icon">
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </span>
        </UnstyledButton>
      </Tooltip>
      <Tooltip label="Cerrar sesión" position="right">
        <UnstyledButton
          className="nav-rail-item"
          data-danger="true"
          aria-label="Cerrar sesión"
          onClick={logout}
        >
          <span className="navlink-icon">
            <LogOut size={18} />
          </span>
        </UnstyledButton>
      </Tooltip>
    </div>
  );
};

export default NavRail;
