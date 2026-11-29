import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Button, Card, Center, Code, Stack, Text, Title } from '@mantine/core';
import { TriangleAlert } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary capturó un error de render:', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <Center mih="100vh" p="md">
        <Card withBorder padding="xl" radius="lg" maw={560} w="100%">
          <Stack gap="md" align="center" ta="center">
            <TriangleAlert size={32} color="var(--mantine-color-red-5)" />
            <Title order={3}>Algo salió mal</Title>
            <Text size="sm" c="dimmed">
              Ocurrió un error al renderizar la aplicación. Recarga la página; si persiste,
              comparte el error de abajo.
            </Text>
            <Code block style={{ textAlign: 'left', maxHeight: 160, overflow: 'auto' }}>
              {error.message}
            </Code>
            <Button variant="light" onClick={() => window.location.reload()}>
              Recargar aplicación
            </Button>
          </Stack>
        </Card>
      </Center>
    );
  }
}

export default ErrorBoundary;
