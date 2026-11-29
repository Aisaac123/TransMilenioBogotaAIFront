import { useState, useEffect } from 'react';
import { Card, Center, Group, Loader, Select, Stack, Text, ThemeIcon } from '@mantine/core';
import { Map as MapIcon } from 'lucide-react';
import type { DashboardExecution } from '../../services/types/dashboard.types';
import { API_CONFIG } from '../../config/api';

interface DashboardMapProps {
  executions: DashboardExecution[];
}

const DashboardMap = ({ executions }: DashboardMapProps) => {
  const [selectedExecutionId, setSelectedExecutionId] = useState<string>('');
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const effectiveExecutionId = selectedExecutionId || executions[0]?.execution_id || '';

  useEffect(() => {
    const fetchVisualization = async () => {
      if (!effectiveExecutionId) return;

      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(
          `${API_CONFIG.BASE_URL}/results/${effectiveExecutionId}/visualization/routes_map_interactive`,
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

    fetchVisualization();
  }, [effectiveExecutionId]);

  const executionOptions = executions.map((e) => ({
    value: e.execution_id,
    label: `${e.execution_id} — ${new Date(e.timestamp).toLocaleString()}`,
  }));

  return (
    <Card withBorder padding="lg" radius="md">
      <Stack gap="md">
        <Group justify="space-between" wrap="wrap">
          <Group gap="sm">
            <ThemeIcon variant="light" size="lg" radius="md">
              <MapIcon size={18} />
            </ThemeIcon>
            <Text fw={700} size="lg">Mapa de Rutas Activas</Text>
          </Group>
          <Select
            placeholder="Seleccionar ejecución"
            data={executionOptions}
            value={effectiveExecutionId || null}
            onChange={(value) => setSelectedExecutionId(value ?? '')}
            searchable
            w={320}
            maw="100%"
          />
        </Group>

        <div
          style={{
            height: 500,
            borderRadius: 'var(--mantine-radius-md)',
            border: '1px dashed var(--mantine-color-default-border)',
            position: 'relative',
            overflow: 'hidden',
            backgroundColor: 'var(--mantine-color-body)',
          }}
        >
          {isLoading && (
            <Center style={{ position: 'absolute', inset: 0, backgroundColor: 'color-mix(in srgb, var(--mantine-color-body) 70%, transparent)', zIndex: 1 }}>
              <Stack align="center" gap="sm">
                <Loader />
                <Text size="sm" fw={500}>Cargando mapa...</Text>
              </Stack>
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

          {!isLoading && !error && !htmlContent && (
            <Center h="100%">
              <Text c="dimmed">No hay mapa disponible para esta ejecución</Text>
            </Center>
          )}
        </div>
      </Stack>
    </Card>
  );
};

export default DashboardMap;
