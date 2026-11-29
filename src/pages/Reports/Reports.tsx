import { useState } from 'react';
import { useReports } from '../../hooks/useReports';
import { useHistory } from '../../hooks/useHistory';
import { useLocation } from 'react-router-dom';
import { Alert, Button, Card, Group, Select, SimpleGrid, Stack, Switch, Text, ThemeIcon } from '@mantine/core';
import { CheckCircle2, Download, FileSpreadsheet, FileText } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';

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
    { key: 'pdf', title: 'Informe PDF', description: 'Reporte completo de optimización', icon: <FileText size={22} />, action: () => run(() => generatePDF(selectedExecutionId, options)) },
    { key: 'excel', title: 'Hoja de Cálculo Excel', description: 'Datos detallados en formato Excel', icon: <FileSpreadsheet size={22} />, action: () => run(() => generateExcel(selectedExecutionId, options)) },
    { key: 'html', title: 'Informe HTML', description: 'Reporte interactivo en HTML', icon: <FileText size={22} />, action: () => run(() => generateHTML(selectedExecutionId, options)) },
  ];

  return (
    <Stack gap="xl">
      <PageHeader
        title="Informes"
        description="Genera y descarga reportes de optimización"
      />

      <Card withBorder padding="lg" radius="md">
        <Stack gap="md">
          <Text fw={700} size="lg">Seleccionar Ejecución</Text>
          <Select
            label="Ejecución"
            placeholder="Seleccionar ejecución..."
            data={executionOptions}
            value={selectedExecutionId || null}
            onChange={(v) => setSelectedExecutionId(v ?? '')}
            searchable
            clearable
          />
          {selectedExecutionId && (
            <Alert color="green" variant="light" icon={<CheckCircle2 size={18} />}>
              Ejecución seleccionada: {selectedExecutionId}
            </Alert>
          )}
        </Stack>
      </Card>

      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        {formats.map((format) => (
          <Card key={format.key} withBorder padding="lg" radius="md">
            <Stack gap="md" h="100%">
              <Group gap="sm">
                <ThemeIcon variant="light" size="xl" radius="md">
                  {format.icon}
                </ThemeIcon>
                <div>
                  <Text fw={700}>{format.title}</Text>
                  <Text size="xs" c="dimmed">{format.description}</Text>
                </div>
              </Group>
              <Button
                fullWidth
                leftSection={<Download size={16} />}
                loading={isGenerating}
                disabled={!selectedExecutionId}
                onClick={format.action}
                mt="auto"
              >
                Descargar {format.key.toUpperCase()}
              </Button>
            </Stack>
          </Card>
        ))}
      </SimpleGrid>

      <Card withBorder padding="lg" radius="md">
        <Stack gap="sm">
          <Text fw={700} size="lg">Opciones de Exportación</Text>
          <Switch label="Incluir KPIs" checked={includeKPIs} onChange={(e) => setIncludeKPIs(e.currentTarget.checked)} />
          <Switch label="Incluir rutas detalladas" checked={includeRoutes} onChange={(e) => setIncludeRoutes(e.currentTarget.checked)} />
          <Switch label="Incluir comparación antes/después" checked={includeComparison} onChange={(e) => setIncludeComparison(e.currentTarget.checked)} />
          <Switch label="Incluir gráficos" checked={includeCharts} onChange={(e) => setIncludeCharts(e.currentTarget.checked)} />
        </Stack>
      </Card>

      {error && <Alert color="red" variant="light">{error}</Alert>}
    </Stack>
  );
};

export default Reports;
