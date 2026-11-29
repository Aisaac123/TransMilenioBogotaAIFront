import { useState } from 'react';
import { useReports } from '../../hooks/useReports';
import { useHistory } from '../../hooks/useHistory';
import { useLocation } from 'react-router-dom';
import { Alert, Button, Card, Group, Select, SimpleGrid, Stack, Switch, Text } from '@mantine/core';
import { CheckCircle2, Download, FileSpreadsheet, FileText } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import { ListChecks } from 'lucide-react';

const Reports = () => {
  const { isGenerating, generatePDF, generateExcel, generateHTML } = useReports();
  const { history } = useHistory();
  const location = useLocation();
  const [selectedExecutionId, setSelectedExecutionId] = useState<string>(
    () => location.state?.selectedExecutionId ?? ''
  );
  const [includeKPIs, setIncludeKPIs] = useState(true);
  const [includeRoutes, setIncludeRoutes] = useState(true);
  const [includeComparison, setIncludeComparison] = useState(true);
  const [includeCharts, setIncludeCharts] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const options = {
    include_kpis: includeKPIs,
    include_routes: includeRoutes,
    include_comparison: includeComparison,
    include_charts: includeCharts,
  };

  const run = async (fn: () => Promise<unknown>) => {
    if (!selectedExecutionId) return;
    setError(null);
    try {
      await fn();
    } catch {
      setError('Error al generar el reporte. Por favor, intenta nuevamente.');
    }
  };

  const executionOptions = history.map((execution) => ({
    value: execution.execution_id,
    label: `${execution.execution_id} - ${new Date(execution.timestamp).toLocaleString('es-CO')}`,
  }));

  const formats = [
    { key: 'pdf', title: 'Informe PDF', description: 'Reporte completo de optimización', icon: <FileText size={20} />, action: () => run(() => generatePDF(selectedExecutionId, options)) },
    { key: 'excel', title: 'Hoja de Cálculo Excel', description: 'Datos detallados en formato Excel', icon: <FileSpreadsheet size={20} />, action: () => run(() => generateExcel(selectedExecutionId, options)) },
    { key: 'html', title: 'Informe HTML', description: 'Reporte interactivo en HTML', icon: <FileText size={20} />, action: () => run(() => generateHTML(selectedExecutionId, options)) },
  ];

  const exportOptions = [
    { label: 'Incluir KPIs', checked: includeKPIs, set: setIncludeKPIs },
    { label: 'Incluir rutas detalladas', checked: includeRoutes, set: setIncludeRoutes },
    { label: 'Incluir comparación antes/después', checked: includeComparison, set: setIncludeComparison },
    { label: 'Incluir gráficos', checked: includeCharts, set: setIncludeCharts },
  ];

  return (
    <Stack gap="xl">
      <PageHeader
        title="Informes"
        description="Genera y descarga reportes de optimización"
      />

      <Card withBorder padding="lg" radius="lg">
        <Stack gap="lg">
          <SectionHeader title="Seleccionar Ejecución" icon={<FileText size={18} />} />
          <Select
            placeholder="Seleccionar ejecución..."
            data={executionOptions}
            value={selectedExecutionId || null}
            onChange={(v) => setSelectedExecutionId(v ?? '')}
            searchable
            clearable
          />
          {selectedExecutionId && (
            <Alert color="green" variant="light" icon={<CheckCircle2 size={18} />}>
              Ejecución seleccionada:{' '}
              <Text span ff="monospace" fw={600}>{selectedExecutionId}</Text>
            </Alert>
          )}
        </Stack>
      </Card>

      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        {formats.map((format) => (
          <Card
            key={format.key}
            className="action-card"
            withBorder
            padding="lg"
            radius="lg"
            style={{ cursor: 'pointer' }}
            onClick={selectedExecutionId ? format.action : undefined}
          >
            <Stack gap="md" h="100%">
              <Group gap="sm">
                <Text
                  ff="monospace"
                  fw={800}
                  size="lg"
                  c="dimmed"
                  style={{ letterSpacing: '-0.02em', minWidth: 44 }}
                >
                  {format.key.toUpperCase()}
                </Text>
                <div style={{ flex: 1 }} />
                <Download size={18} style={{ color: 'var(--mantine-color-dimmed)' }} />
              </Group>
              <div>
                <Text fw={700} size="sm">{format.title}</Text>
                <Text size="xs" c="dimmed">{format.description}</Text>
              </div>
              <Button
                fullWidth
                variant={format.key === 'pdf' ? 'filled' : 'default'}
                leftSection={<Download size={16} />}
                loading={isGenerating}
                disabled={!selectedExecutionId}
                onClick={(e) => {
                  e.stopPropagation();
                  format.action();
                }}
                mt="auto"
                size="sm"
              >
                Descargar
              </Button>
            </Stack>
          </Card>
        ))}
      </SimpleGrid>

      <Card withBorder padding="lg" radius="lg">
        <Stack gap="lg">
          <SectionHeader title="Opciones de Exportación" icon={<ListChecks size={18} />} />
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            {exportOptions.map((opt) => (
              <Switch
                key={opt.label}
                label={opt.label}
                checked={opt.checked}
                onChange={(e) => opt.set(e.currentTarget.checked)}
              />
            ))}
          </SimpleGrid>
        </Stack>
      </Card>

      {error && <Alert color="red" variant="light">{error}</Alert>}
    </Stack>
  );
};

export default Reports;
