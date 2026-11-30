import { Card, Stack } from '@mantine/core';
import { Map as MapIcon } from 'lucide-react';
import RouteMapFrame from '../../components/maps/RouteMapFrame';
import SectionHeader from '../../components/ui/SectionHeader';

interface MapaRutasProps {
  executionId: string;
}

const MapaRutas = ({ executionId }: MapaRutasProps) => {
  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <SectionHeader
          title="Mapa de Rutas"
          description="Recorrido geográfico de las rutas generadas"
          icon={<MapIcon size={18} />}
        />
        <RouteMapFrame executionId={executionId} height={576} />
      </Stack>
    </Card>
  );
};

export default MapaRutas;
