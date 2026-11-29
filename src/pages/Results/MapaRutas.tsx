import { useEffect, useState } from 'react';
import { Center, Loader, Stack, Text } from '@mantine/core';
import { API_CONFIG } from '../../config/api';

interface MapaRutasProps {
  executionId: string;
}

const MapaRutas = ({ executionId }: MapaRutasProps) => {
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchVisualization = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(
          `${API_CONFIG.BASE_URL}/results/${executionId}/visualization/routes_map_interactive`,
          {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error('Error al cargar el mapa de rutas');
        }

        const html = await response.text();
        setHtmlContent(html);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error desconocido');
      } finally {
        setIsLoading(false);
      }
    };

    if (executionId) {
      fetchVisualization();
    }
  }, [executionId]);

  return (
    <div
      style={{
        border: '1px solid var(--mantine-color-default-border)',
        borderRadius: 'var(--mantine-radius-md)',
        padding: 'var(--mantine-spacing-lg)',
        backgroundColor: 'var(--mantine-color-body)',
      }}
    >
      <Stack gap="md">
        <Text fw={700} size="lg">Mapa de Rutas</Text>
        <div style={{ height: 576, borderRadius: 'var(--mantine-radius-md)', overflow: 'hidden', position: 'relative' }}>
          {isLoading && (
            <Center h="100%">
              <Loader />
            </Center>
          )}
          {error && (
            <Center h="100%">
              <Text c="red" size="sm">{error}</Text>
            </Center>
          )}
          {!isLoading && !error && htmlContent && (
            <iframe
              srcDoc={htmlContent}
              style={{ width: '100%', height: '100%', border: 0 }}
              title="Mapa de Rutas"
              sandbox="allow-scripts allow-same-origin"
            />
          )}
        </div>
      </Stack>
    </div>
  );
};

export default MapaRutas;
