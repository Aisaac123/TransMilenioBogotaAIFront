import { useEffect, useState } from 'react';
import { Card, Center, Skeleton, Stack, Text } from '@mantine/core';
import { Map as MapIcon } from 'lucide-react';
import { API_CONFIG } from '../../config/api';
import SectionHeader from '../../components/ui/SectionHeader';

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
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <SectionHeader
          title="Mapa de Rutas"
          description="Recorrido geográfico de las rutas generadas"
          icon={<MapIcon size={18} />}
        />
        <div
          style={{
            height: 576,
            borderRadius: 'var(--mantine-radius-lg)',
            overflow: 'hidden',
            position: 'relative',
            backgroundColor: 'var(--mantine-color-body)',
            border: '1px solid var(--mantine-color-default-border)',
          }}
        >
          {isLoading && (
            <Skeleton visible height="100%" radius={0}>
              <Center h="100%">
                <Text size="sm" c="dimmed">Cargando mapa...</Text>
              </Center>
            </Skeleton>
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
    </Card>
  );
};

export default MapaRutas;
