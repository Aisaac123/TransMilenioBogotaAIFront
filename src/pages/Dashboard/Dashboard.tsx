import { useDashboardData } from '../../hooks/useDashboardData';
import { Alert, SimpleGrid, Skeleton, Stack, Text } from '@mantine/core';
import { Play, Settings, FileText } from 'lucide-react';
import DashboardKPIs from './DashboardKPIs';
import DashboardMap from './DashboardMap';
import FitnessTrend from './FitnessTrend';
import QuickActions from './QuickActions';
import RecentActivity from './RecentActivity';
import SystemStatusCard from './SystemStatus';
import PageHeader from '../../components/ui/PageHeader';

const Dashboard = () => {
  const { data, isLoading, error } = useDashboardData();

  if (isLoading) {
    return (
      <Stack gap="xl">
        <Skeleton height={64} radius="lg" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 'var(--mantine-spacing-md)' }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} height={140} radius="lg" />
          ))}
        </div>
        <Skeleton height={560} radius="lg" />
        <Skeleton height={240} radius="lg" />
        <SimpleGrid cols={{ base: 1, lg: 2 }}>
          <Skeleton height={300} radius="lg" />
          <Skeleton height={300} radius="lg" />
        </SimpleGrid>
      </Stack>
    );
  }

  if (error) {
    return (
      <Alert color="red" variant="light" title="Error">
        {error}
      </Alert>
    );
  }

  if (!data) {
    return (
      <Text c="dimmed">No hay datos disponibles</Text>
    );
  }

  const quickActions = [
    { id: '1', label: 'Nueva Optimización', icon: <Play size={18} />, path: '/optimization' },
    { id: '2', label: 'Configurar Parámetros', icon: <Settings size={18} />, path: '/optimization' },
    { id: '3', label: 'Generar Informe', icon: <FileText size={18} />, path: '/reports' },
  ];

  return (
    <Stack gap="xl">
      <PageHeader
        title="Dashboard General"
        description="Sistema de Soporte a Decisiones - TransMilenio Bogotá"
      />

      <DashboardKPIs kpis={data.kpis} />
      <FitnessTrend executions={data.recent_executions ?? []} />
      <DashboardMap executions={data.recent_executions ?? []} />
      <SimpleGrid cols={{ base: 1, lg: 2, xl: 3 }}>
        <RecentActivity executions={data.recent_executions ?? []} />
        <QuickActions actions={quickActions} />
        <SystemStatusCard status={data.system_status} />
      </SimpleGrid>
    </Stack>
  );
};

export default Dashboard;
