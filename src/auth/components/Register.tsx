import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Group, PasswordInput, Stack, Text, TextInput } from '@mantine/core';
import { useMantineColorScheme, useComputedColorScheme } from '@mantine/core';
import { Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { AuthLayout, AuthFooterLink } from './AuthLayout';

const Register = () => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme('light');
  const isDark = computed === 'dark';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    try {
      await register(name, username, password);
      navigate('/dashboard');
    } catch {
      setError('Error al registrar usuario');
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
      <Stack gap="xs">
        <Text size="sm" ta="center" c="dimmed">
          Tema actual: {isDark ? 'oscuro' : 'claro'}
        </Text>
        <Group justify="center" gap="xs">
          <Button
            size="compact-sm"
            variant={isDark ? 'default' : 'filled'}
            leftSection={<Sun size={14} />}
            onClick={() => setColorScheme('light')}
          >
            Claro
          </Button>
          <Button
            size="compact-sm"
            variant={isDark ? 'filled' : 'default'}
            leftSection={<Moon size={14} />}
            onClick={() => setColorScheme('dark')}
          >
            Oscuro
          </Button>
        </Group>
      </Stack>
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <TextInput
            label="Nombre Completo"
            placeholder="Ingresa tu nombre"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
            required
          />
          <TextInput
            label="Usuario"
            placeholder="Ingresa tu usuario"
            value={username}
            onChange={(e) => setUsername(e.currentTarget.value)}
            required
          />
          <PasswordInput
            label="Contraseña"
            placeholder="Ingresa tu contraseña"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            required
          />
          <PasswordInput
            label="Confirmar Contraseña"
            placeholder="Confirma tu contraseña"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.currentTarget.value)}
            required
          />
          {error && <Alert color="red" variant="light">{error}</Alert>}
          <Button type="submit" fullWidth>
            Registrarse
          </Button>
        </Stack>
      </form>
    </AuthLayout>
  );
};

export default Register;
