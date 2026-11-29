import { useDashboardData } from '../../hooks/useDashboardData';
import { Alert, Center, Loader, SimpleGrid, Stack, Text } from '@mantine/core';
import { Play, Settings, FileText } from 'lucide-react';
import DashboardKPIs from './DashboardKPIs';
import DashboardMap from './DashboardMap';
import QuickActions from './QuickActions';
import RecentActivity from './RecentActivity';
import PageHeader from '../../components/ui/PageHeader';

const Dashboard = () => {
  const { data, isLoading, error } = useDashboardData();

  if (isLoading) {
    return (
      <Center py="xl">
        <Loader size="lg" />
      </Center>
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
      <DashboardMap executions={data.recent_executions} />
      <SimpleGrid cols={{ base: 1, lg: 2 }}>
        <RecentActivity executions={data.recent_executions} />
        <QuickActions actions={quickActions} />
      </SimpleGrid>
    </Stack>
  );
};

export default Dashboard;
