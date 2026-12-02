import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Group, PasswordInput, Stack, TextInput } from '@mantine/core';
import { useMantineColorScheme, useComputedColorScheme } from '@mantine/core';
import { AtSign, KeyRound, Mail, Moon, Sun, User } from 'lucide-react';
import PillToggle from '../../components/ui/PillToggle';
import { useAuth } from '../context/useAuth';
import { AuthLayout, AuthFooterLink } from './AuthLayout';

const Register = () => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme('light');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Ingresa un correo electrónico válido');
      return;
    }

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    try {
      await register(name, username, email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar usuario');
    }
  };

  return (
    <AuthLayout
      title="TransMind DSS"
      subtitle="Sistema de Soporte a Decisiones - TransMilenio Bogotá"
      footer={
        <Group gap={4} justify="center">
          <span>¿Ya tienes una cuenta?</span>
          <AuthFooterLink to="/login" label="Inicia Sesión" />
        </Group>
      }
    >
      <Stack gap="xs" ta="center">
        <PillToggle
          value={computed}
          onChange={(v) => setColorScheme(v)}
          options={[
            { value: 'light', label: 'Claro', icon: <Sun size={14} /> },
            { value: 'dark', label: 'Oscuro', icon: <Moon size={14} /> },
          ]}
        />
      </Stack>
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <TextInput
            label="Nombre Completo"
            placeholder="Ingresa tu nombre"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            required
            leftSection={<User size={16} style={{ color: 'var(--mantine-color-dimmed)' }} />}
          />
          <TextInput
            label="Usuario"
            placeholder="Ingresa tu usuario"
            value={username}
            onChange={(e) => setUsername(e.currentTarget.value)}
            required
            leftSection={<AtSign size={16} style={{ color: 'var(--mantine-color-dimmed)' }} />}
          />
          <TextInput
            label="Correo electrónico"
            placeholder="tucorreo@ejemplo.com"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
            required
            leftSection={<Mail size={16} style={{ color: 'var(--mantine-color-dimmed)' }} />}
          />
          <PasswordInput
            label="Contraseña"
            placeholder="Ingresa tu contraseña"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            required
            leftSection={<KeyRound size={16} style={{ color: 'var(--mantine-color-dimmed)' }} />}
          />
          <PasswordInput
            label="Confirmar Contraseña"
            placeholder="Confirma tu contraseña"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.currentTarget.value)}
            required
            leftSection={<KeyRound size={16} style={{ color: 'var(--mantine-color-dimmed)' }} />}
          />
          {error && <Alert color="red" variant="light">{error}</Alert>}
          <Button type="submit" fullWidth leftSection={<KeyRound size={16} />}>
            Registrarse
          </Button>
        </Stack>
      </form>
    </AuthLayout>
  );
};

export default Register;
