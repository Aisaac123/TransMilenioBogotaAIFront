import { Badge, Card, Stack, Table, Text } from '@mantine/core';
import { Route as RouteIcon } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';
import EmptyState from '../../components/ui/EmptyState';
import { slotLabel } from '../../utils/format';

interface RouteDetailsTableProps {
  resultsBySlot: Record<string, unknown>;
}

// F-12: el backend nombra las rutas "Ruta {slot}-{idx}" y la franja ya se
// muestra en su columna — la etiqueta se compone con la posición en el
// array del slot, sin parsear el string. Un route_name que NO siga ese
// patrón (nombre personalizado) se respeta tal cual.
const GENERATED_NAME = /^Ruta \d+-\d+$/;
const routeLabel = (routeName: string | undefined, index: number): string =>
  routeName && !GENERATED_NAME.test(routeName) ? routeName : `Ruta ${index + 1}`;

interface FlatRoute {
  slot: string;
  routeIndex: number;
  route_name?: string;
  fitness_score?: number | null;
  demand_served?: number | null;
  total_distance_km?: number | null;
  total_travel_time_min?: number | null;
  num_stops?: number;
}

interface SlotRoute {
  route_id?: string;
  route_name?: string;
  fitness_score?: number | null;
  demand_served?: number | null;
  total_distance_km?: number | null;
  total_travel_time_min?: number | null;
  stops?: unknown[];
}

const isSlotRoute = (value: unknown): value is SlotRoute =>
  typeof value === 'object' && value !== null;

const flattenRoutes = (resultsBySlot: Record<string, unknown>): FlatRoute[] => {
  const allRoutes: FlatRoute[] = [];

  Object.keys(resultsBySlot).forEach((slotKey) => {
    const slotData = resultsBySlot[slotKey];

    if (Array.isArray(slotData)) {
      slotData.forEach((route: unknown, index: number) => {
        if (!isSlotRoute(route)) return;
        allRoutes.push({
          slot: slotKey,
          routeIndex: index,
          route_name: routeLabel(route.route_name, index),
          fitness_score: route.fitness_score,
          demand_served: route.demand_served,
          total_distance_km: route.total_distance_km,
          total_travel_time_min: route.total_travel_time_min,
          num_stops: route.stops ? route.stops.length : 0,
        });
      });
    }
  });

  return allRoutes;
};

const fmt = (value: number | null | undefined, decimals = 2, suffix = '') =>
  value != null ? `${value.toFixed(decimals)}${suffix}` : 'N/A';

const RouteDetailsTable = ({ resultsBySlot }: RouteDetailsTableProps) => {
  const allRoutes = flattenRoutes(resultsBySlot);

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <SectionHeader
          title="Detalle de Rutas Generadas"
          description={`${allRoutes.length} ruta${allRoutes.length === 1 ? '' : 's'} en total`}
          icon={<RouteIcon size={18} />}
        />
        {allRoutes.length === 0 ? (
          <EmptyState
            icon={<RouteIcon size={22} />}
            title="Sin rutas generadas"
            description="Esta ejecución no produjo rutas para mostrar."
          />
        ) : (
          <Table highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Franja</Table.Th>
                <Table.Th>Ruta</Table.Th>
                <Table.Th>Fitness</Table.Th>
                <Table.Th>Demanda</Table.Th>
                <Table.Th>Distancia (km)</Table.Th>
                <Table.Th>Tiempo (min)</Table.Th>
                <Table.Th>Paradas</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {allRoutes.map((route, index) => (
                <Table.Tr key={`${route.slot}-${route.routeIndex}-${index}`}>
                  <Table.Td>
                    <Badge variant="light" color="gray" size="sm" radius="sm">
                      {slotLabel(route.slot)}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" fw={600}>{route.route_name || `Ruta ${route.routeIndex + 1}`}</Text>
                  </Table.Td>
                  <Table.Td>
                    {route.fitness_score != null ? (
                      <Badge
                        variant="light"
                        color={route.fitness_score >= 0.7 ? 'green' : route.fitness_score >= 0.4 ? 'yellow' : 'gray'}
                        size="sm"
                        radius="sm"
                        style={{ fontFamily: 'ui-monospace, monospace' }}
                      >
                        {route.fitness_score.toFixed(3)}
                      </Badge>
                    ) : (
                      'N/A'
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" ff="monospace">
                      {route.demand_served != null ? route.demand_served.toLocaleString() : 'N/A'}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" ff="monospace" c="dimmed">{fmt(route.total_distance_km)}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" ff="monospace" c="dimmed">{fmt(route.total_travel_time_min, 0)}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" fw={600}>{route.num_stops ?? 'N/A'}</Text>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Stack>
    </Card>
  );
};

export default RouteDetailsTable;
