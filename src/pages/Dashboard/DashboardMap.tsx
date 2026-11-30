import { useState } from 'react';
import { Card, Select, Stack } from '@mantine/core';
import { Map as MapIcon } from 'lucide-react';
import type { DashboardExecution } from '../../services/types/dashboard.types';
import RouteMapFrame from '../../components/maps/RouteMapFrame';
import SectionHeader from '../../components/ui/SectionHeader';

interface DashboardMapProps {
  executions: DashboardExecution[];
}

const DashboardMap = ({ executions }: DashboardMapProps) => {
  const [selectedExecutionId, setSelectedExecutionId] = useState<string>('');
  // Solo ejecuciones completadas tienen mapa generado; las demás darían 404.
  const completed = executions.filter((e) => e.status === 'completed');
  const effectiveExecutionId = selectedExecutionId || completed[0]?.execution_id || '';

  const executionOptions = completed.map((e) => ({
    value: e.execution_id,
    label: `${e.execution_id} — ${new Date(e.timestamp).toLocaleString('es-CO')}`,
  }));

  return (
    <Card withBorder padding="lg" radius="lg">
      <Stack gap="md">
        <SectionHeader
          title="Mapa de Rutas Activas"
          description="Visualización geográfica de la última optimización"
          icon={<MapIcon size={18} />}
          action={
            <Select
              placeholder="Seleccionar ejecución"
              data={executionOptions}
              value={effectiveExecutionId || null}
              onChange={(value) => setSelectedExecutionId(value ?? '')}
              searchable
              w={320}
              maw="100%"
            />
          }
        />

        <RouteMapFrame executionId={effectiveExecutionId} height={500} />
      </Stack>
    </Card>
  );
};

export default DashboardMap;
