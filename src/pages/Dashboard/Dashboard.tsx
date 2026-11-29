import { useDashboardData } from '../../hooks/useDashboardData';
import { Alert, Center, Loader, Stack, Text, Title } from '@mantine/core';
import { Play, Settings, FileText } from 'lucide-react';
import DashboardKPIs from './DashboardKPIs';
import DashboardMap from './DashboardMap';
import QuickActions from './QuickActions';
import SystemStatus from './SystemStatus';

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
      <div>
        <Title order={2}>Dashboard General</Title>
        <Text c="dimmed" size="sm">
          Sistema de Soporte a Decisiones - TransMilenio Bogotá
        </Text>
      </div>

      <DashboardKPIs kpis={data.kpis} />
      <DashboardMap executions={data.recent_executions} />
      <SystemStatus status={data.system_status} />
      <QuickActions actions={quickActions} />
    </Stack>
  );
};

export default Dashboard;
