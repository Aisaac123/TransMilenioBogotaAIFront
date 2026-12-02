import { useState, type ReactNode } from 'react';
import { useReports, type ReportFormat } from '../../hooks/useReports';
import { useHistory } from '../../hooks/useHistory';
import { useLocation } from 'react-router-dom';
import { Alert, Button, Card, Group, Select, SimpleGrid, Stack, Switch, Text, ThemeIcon } from '@mantine/core';
import { CheckCircle2, Code2, Download, FileSpreadsheet, FileText, ListChecks } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import SectionHeader from '../../components/ui/SectionHeader';

const Reports = () => {
  const { generatingFormat, generatePDF, generateExcel, generateHTML } = useReports();
  const { history } = useHistory();
  const location = useLocation();
  const [selectedExecutionId, setSelectedExecutionId] = useState<string>(
    () => location.state?.selectedExecutionId ?? ''
  );
  const [includeKPIs, setIncludeKPIs] = useState(true);
  const [includeRoutes, setIncludeRoutes] = useState(true);
  const [includeComparison, setIncludeComparison] = useState(true);
  const [includeCharts, setIncludeCharts] = useState(true);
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

  // El click en la tarjeta bypasea el botón (que queda en loading):
  // sin este guard se podía lanzar una segunda generación del mismo formato.
  const handleFormatAction = (key: ReportFormat, fn: () => Promise<unknown>) => {
    if (generatingFormat === key) return;
    run(fn);
  };

  const MODE_SHORT: Record<string, string> = { individual: 'Rutas individuales', weighted: 'Rutas individuales', map: 'Mapa de rutas', mapa: 'Mapa de rutas' };
  const executionOptions = history.map((execution) => ({
    value: execution.execution_id,
    label: `${execution.execution_id} · ${MODE_SHORT[execution.mode] ?? execution.mode} · ${new Date(execution.timestamp).toLocaleString('es-CO')}`,
  }));

  const formats: { key: ReportFormat; title: string; description: string; icon: ReactNode; action: () => void }[] = [
    { key: 'pdf', title: 'Informe PDF', description: 'Reporte completo de optimización', icon: <FileText size={20} />, action: () => handleFormatAction('pdf', () => generatePDF(selectedExecutionId, options)) },
    { key: 'excel', title: 'Hoja de Cálculo Excel', description: 'Datos detallados en formato Excel', icon: <FileSpreadsheet size={20} />, action: () => handleFormatAction('excel', () => generateExcel(selectedExecutionId, options)) },
    { key: 'html', title: 'Informe HTML', description: 'Reporte interactivo en HTML', icon: <Code2 size={20} />, action: () => handleFormatAction('html', () => generateHTML(selectedExecutionId, options)) },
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

      <Card withBorder padding="lg" radius="lg" className="section-card">
        <Stack gap="lg">
          <SectionHeader title="Seleccionar Ejecución" description="Elige la ejecución base del reporte" icon={<FileText size={18} />} />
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
              <Group justify="space-between" wrap="nowrap">
                <ThemeIcon variant="default" radius="md" size="lg" className="icon-tile-accent">
                  {format.icon}
                </ThemeIcon>
                <Text
                  ff="monospace"
                  fw={800}
                  size="xs"
                  c="dimmed"
                  style={{ letterSpacing: '0.12em' }}
                >
                  {format.key.toUpperCase()}
                </Text>
              </Group>
              <div>
                <Text fw={700} size="sm">{format.title}</Text>
                <Text size="xs" c="dimmed">{format.description}</Text>
              </div>
              <Button
                fullWidth
                variant={format.key === 'pdf' ? 'filled' : 'default'}
                leftSection={<Download size={16} />}
                loading={generatingFormat === format.key}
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

      <Card withBorder padding="lg" radius="lg" className="section-card">
        <Stack gap="lg">
          <SectionHeader title="Opciones de Exportación" description="Secciones incluidas en el reporte" icon={<ListChecks size={18} />} />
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
