import { useEffect, useState } from 'react';
import { Center, Skeleton, Text } from '@mantine/core';
import { API_CONFIG, API_ENDPOINTS } from '../../config/api';

interface RouteMapFrameProps {
  executionId: string;
  height?: number;
}

/**
 * iframe con el HTML del mapa interactivo de rutas de una ejecución.
 * El backend sirve el archivo folium como text/html; se incrusta vía srcDoc.
 */
const RouteMapFrame = ({ executionId, height = 500 }: RouteMapFrameProps) => {
  const [htmlContent, setHtmlContent] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchVisualization = async () => {
      if (!executionId) {
        setIsLoading(false);
        setHtmlContent('');
        return;
      }
      try {
        setIsLoading(true);
        setError(null);
        const response = await fetch(
          `${API_CONFIG.BASE_URL}${API_ENDPOINTS.RESULTS_VISUALIZATION(executionId, 'routes_map_interactive')}`,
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
        if (!cancelled) setHtmlContent(html);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Error desconocido');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    fetchVisualization();
    return () => {
      cancelled = true;
    };
  }, [executionId]);

  return (
    <div
      style={{
        height,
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
      {!isLoading && !error && !htmlContent && (
        <Center h="100%">
          <Text c="dimmed">No hay mapa disponible para esta ejecución</Text>
        </Center>
      )}
    </div>
  );
};

export default RouteMapFrame;
