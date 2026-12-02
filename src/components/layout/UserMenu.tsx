import { useState } from 'react';
import { Avatar, Menu, Text, UnstyledButton } from '@mantine/core';
import { ChevronsUpDown, LogOut, Pencil } from 'lucide-react';
import { useAuth } from '../../auth/context/useAuth';
import EditProfile from '../../auth/components/EditProfile';
import ThemeToggle from '../ui/ThemeToggle';

/** Tarjeta de perfil del pie de navbar: avatar + menú de cuenta. */
const UserMenu = () => {
  const { user, logout } = useAuth();
  const [editOpen, setEditOpen] = useState(false);

  if (!user) return null;

  return (
    <>
      <div className="profile-card">
        <Menu shadow="md" width={220} position="top-start">
          <Menu.Target>
            <UnstyledButton className="profile-card-trigger">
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
            <div className="profile-card-texts">
              <Text size="sm" fw={600} truncate style={{ lineHeight: 1.2 }}>
                {user.name}
              </Text>
              <Text size="xs" c="dimmed" truncate style={{ lineHeight: 1.2 }}>
                {user.username}
              </Text>
            </div>
            <ChevronsUpDown size={15} className="profile-card-chevron" />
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
        <div className="profile-card-side">
          <ThemeToggle />
        </div>
      </div>
      {editOpen && <EditProfile onClose={() => setEditOpen(false)} />}
    </>
  );
};

export default UserMenu;
