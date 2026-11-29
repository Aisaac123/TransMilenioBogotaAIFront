import { Card, Stack, Table, Text } from '@mantine/core';
import { Route as RouteIcon } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';

interface RouteDetailsTableProps {
  resultsBySlot: Record<string, unknown>;
}

const adjustRouteName = (routeName: string): string => {
  const match = routeName.match(/Ruta (\d+)-(\d+)/);
  if (match) {
    const slotNum = match[1];
    const routeNum = parseInt(match[2], 10);
    return `Ruta ${slotNum}-${routeNum + 1}`;
  }
  return routeName;
};

interface FlatRoute {
  slot: string;
  routeIndex: number;
  route_name?: string;
  fitness_score?: number;
  demand_served?: number;
  total_distance_km?: number;
  total_travel_time_min?: number;
  num_stops?: number;
}

interface SlotRoute {
  route_id?: string;
  route_name?: string;
  fitness_score?: number;
  demand_served?: number;
  total_distance_km?: number;
  total_travel_time_min?: number;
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
          route_name: route.route_name ? adjustRouteName(route.route_name) : `Ruta ${index + 1}`,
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

const fmt = (value: number | undefined, decimals = 2, suffix = '') =>
  value !== undefined ? `${value.toFixed(decimals)}${suffix}` : 'N/A';

const RouteDetailsTable = ({ resultsBySlot }: RouteDetailsTableProps) => {
  const allRoutes = flattenRoutes(resultsBySlot);

  return (
    <Card withBorder padding="lg" radius="lg">
      <Stack gap="lg">
        <SectionHeader
          title="Detalle de Rutas Generadas"
          description={`${allRoutes.length} rutas en total`}
          icon={<RouteIcon size={18} />}
        />
        {allRoutes.length === 0 ? (
          <Text size="sm" c="dimmed">No hay rutas disponibles</Text>
        ) : (
          <Table striped highlightOnHover>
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
                  <Table.Td fw={600}>{route.slot}</Table.Td>
                  <Table.Td>{route.route_name || `Ruta ${route.routeIndex + 1}`}</Table.Td>
                  <Table.Td>{fmt(route.fitness_score)}</Table.Td>
                  <Table.Td>{route.demand_served !== undefined ? route.demand_served.toLocaleString() : 'N/A'}</Table.Td>
                  <Table.Td>{fmt(route.total_distance_km)}</Table.Td>
                  <Table.Td>{fmt(route.total_travel_time_min, 0)}</Table.Td>
                  <Table.Td>{route.num_stops ?? 'N/A'}</Table.Td>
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
