import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Group, PasswordInput, Stack, Text, TextInput, ThemeIcon } from '@mantine/core';
import { useAuth } from '../context/useAuth';
import type { Credentials } from '../types/auth.types';
import { z } from 'zod';
import { KeyRound, LogIn, User } from 'lucide-react';
import { AuthLayout, AuthFooterLink } from './AuthLayout';

const loginSchema = z.object({
  username: z.string().min(1, 'Usuario requerido'),
  password: z.string().min(6, 'Mínimo 6 caracteres')
});

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = useCallback(async (credentials: Credentials) => {
    setIsLoading(true);
    setError(null);

    try {
      await login(credentials);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión');
    } finally {
      setIsLoading(false);
    }
  }, [login, navigate]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const result = loginSchema.safeParse({ username, password });
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }

    handleSubmit({ username, password });
  };

  return (
    <AuthLayout
      title="TransMind DSS"
      subtitle="Sistema de Soporte a Decisiones - TransMilenio Bogotá"
      footer={
        <Group gap={4} justify="center">
          <span>¿No tienes una cuenta?</span>
          <AuthFooterLink to="/register" label="Regístrate" />
        </Group>
      }
    >
      <form onSubmit={handleFormSubmit}>
        <Stack gap="md">
          <TextInput
            label="Usuario"
            placeholder="demo"
            value={username}
            onChange={(e) => setUsername(e.currentTarget.value)}
            disabled={isLoading}
            required
            leftSection={<User size={16} style={{ color: 'var(--mantine-color-dimmed)' }} />}
          />
          <PasswordInput
            label="Contraseña"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            disabled={isLoading}
            required
            leftSection={<KeyRound size={16} style={{ color: 'var(--mantine-color-dimmed)' }} />}
          />
          {error && <Alert color="red" variant="light">{error}</Alert>}
          <Button type="submit" loading={isLoading} fullWidth size="md" leftSection={<LogIn size={16} />}>
            Iniciar Sesión
          </Button>
          <Group
            gap="xs"
            justify="center"
            p="xs"
            style={{
              borderRadius: 'var(--mantine-radius-md)',
              border: '1px dashed var(--mantine-color-default-border)',
            }}
          >
            <ThemeIcon variant="default" size="xs" radius="xl" className="icon-tile-accent">
              <KeyRound size={11} />
            </ThemeIcon>
            <Text size="xs" c="dimmed">
              Demo · <Text span ff="monospace" fw={600}>demo</Text> /{' '}
              <Text span ff="monospace" fw={600}>demo123</Text>
            </Text>
          </Group>
        </Stack>
      </form>
    </AuthLayout>
  );
};

export default Login;
