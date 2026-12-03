import { useEffect, useMemo, useRef, useState } from 'react';
import { useHistory } from '../../hooks/useHistory';
import { useMapDatasets } from '../../hooks/useMapDatasets';
import { useSearchParams } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import { Card, Center, Group, Loader, Pagination, Select, Stack, Table, Text, TextInput } from '@mantine/core';
import { History as HistoryIcon, Search } from 'lucide-react';
import { optimizationApi } from '../../services/api/optimizationApi';
import { historyApi } from '../../services/api/historyApi';
import PageHeader from '../../components/ui/PageHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import EmptyState from '../../components/ui/EmptyState';
import ExecutionLogsModal from '../../components/shared/ExecutionLogsModal';
import ExecutionRow from './ExecutionRow';
import {
  MODE_FILTER_OPTIONS,
  MODE_GROUPS,
  PAGE_SIZE,
  STATUS_META,
} from './historyLabels';

const History = () => {
  const { history, isLoading, error, refresh } = useHistory();
  // Nombres de datasets para la columna "Dataset" (id -> name).
  const { datasets } = useMapDatasets();
  const datasetNames = useMemo(
    () => new Map(datasets.map((d) => [d.id, d.name])),
    [datasets],
  );
  const [searchParams] = useSearchParams();
  // Deep-link ?exec=<id>: resalta y hace scroll a esa ejecución (ej. desde /sistema).
  const focusId = searchParams.get('exec');
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});
  const scrolledRef = useRef<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [modeFilter, setModeFilter] = useState<string | null>(null);
  const [logsExecutionId, setLogsExecutionId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((e) => {
      if (statusFilter && e.status !== statusFilter) return false;
      if (modeFilter && (MODE_GROUPS[e.mode] ?? e.mode) !== modeFilter) return false;
      if (q && !e.execution_id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [history, search, statusFilter, modeFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  );

  // Scroll a la fila enfocada una sola vez por focusId (no en cada push WS).
  useEffect(() => {
    if (!focusId || isLoading || scrolledRef.current === focusId) return;
    const row = rowRefs.current[focusId];
    if (row) {
      scrolledRef.current = focusId;
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [focusId, isLoading, filtered]);

  const handleCancel = async (executionId: string) => {
    setCancellingId(executionId);
    try {
      await optimizationApi.cancelOptimization(executionId);
      notifications.show({ color: 'orange', message: 'Ejecución detenida' });
      refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'No se pudo detener la ejecución',
      });
    } finally {
      setCancellingId(null);
    }
  };

  const handleDelete = async (executionId: string) => {
    // Soft-delete en backend: también cancela la ejecución si sigue viva.
    if (!window.confirm(
      `¿Eliminar la ejecución ${executionId.slice(0, 13)}… del historial? ` +
      'Si está en curso se detendrá. Esta acción no se puede deshacer.'
    )) return;
    setDeletingId(executionId);
    try {
      await historyApi.deleteExecution(executionId);
      notifications.show({ color: 'green', message: 'Ejecución eliminada del historial' });
      refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'No se pudo eliminar la ejecución',
      });
    } finally {
      setDeletingId(null);
    }
  };

  if (isLoading) {
    return (
      <Center py="xl">
        <Loader size="lg" />
      </Center>
    );
  }

  if (error) {
    return (
      <Text c="red" size="sm">{error}</Text>
    );
  }

  return (
    <Stack gap="xl">
      <PageHeader
        title="Historial de Ejecuciones"
        description="Registro de todas las optimizaciones realizadas"
      />

      <Card withBorder padding="lg" radius="lg" className="section-card">
        <Stack gap="lg">
          <SectionHeader
            title="Ejecuciones"
            description={`${filtered.length} de ${history.length} registro${history.length === 1 ? '' : 's'}`}
            icon={<HistoryIcon size={18} />}
          />
          {history.length > 0 && (
            <Group gap="sm" wrap="wrap">
              <TextInput
                placeholder="Buscar por ID de ejecución…"
                leftSection={<Search size={14} />}
                value={search}
                onChange={(e) => { setSearch(e.currentTarget.value); setPage(1); }}
                w={{ base: '100%', sm: 280 }}
                size="sm"
              />
              <Select
                placeholder="Todos los estados"
                data={Object.entries(STATUS_META).map(([value, m]) => ({ value, label: m.label }))}
                value={statusFilter}
                onChange={(v) => { setStatusFilter(v); setPage(1); }}
                clearable
                w={{ base: '100%', sm: 200 }}
                size="sm"
              />
              <Select
                placeholder="Todos los modos"
                data={MODE_FILTER_OPTIONS}
                value={modeFilter}
                onChange={(v) => { setModeFilter(v); setPage(1); }}
                clearable
                w={{ base: '100%', sm: 200 }}
                size="sm"
              />
            </Group>
          )}
          {filtered.length === 0 ? (
            <EmptyState
              icon={<HistoryIcon size={22} />}
              title={history.length === 0 ? 'Sin ejecuciones registradas' : 'Sin coincidencias'}
              description={
                history.length === 0
                  ? 'Las optimizaciones que ejecutes quedarán registradas aquí.'
                  : 'Ninguna ejecución coincide con la búsqueda o el filtro actual.'
              }
            />
          ) : (
            <Table.ScrollContainer minWidth={960}>
            <Table highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>ID</Table.Th>
                <Table.Th>Fecha</Table.Th>
                <Table.Th>Modo</Table.Th>
                <Table.Th>Dataset</Table.Th>
                <Table.Th>Algoritmo</Table.Th>
                <Table.Th>Estado</Table.Th>
                <Table.Th>Progreso</Table.Th>
                <Table.Th>Duración</Table.Th>
                <Table.Th>Fitness</Table.Th>
                <Table.Th>Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {pageRows.map((execution) => (
                <ExecutionRow
                  key={execution.execution_id}
                  execution={execution}
                  isFocused={focusId != null && execution.execution_id === focusId}
                  cancelling={cancellingId === execution.execution_id}
                  deleting={deletingId === execution.execution_id}
                  onShowLogs={setLogsExecutionId}
                  onCancel={handleCancel}
                  onDelete={handleDelete}
                  datasetName={
                    execution.dataset_id
                      ? (datasetNames.get(execution.dataset_id) ?? 'Dataset de mapas')
                      : null
                  }
                  rowRef={(el) => { rowRefs.current[execution.execution_id] = el; }}
                />
              ))}
            </Table.Tbody>
          </Table>
            </Table.ScrollContainer>
          )}
          {filtered.length > PAGE_SIZE && (
            <Group justify="space-between" wrap="wrap">
              <Text size="xs" c="dimmed">
                Página {safePage} de {totalPages} · {filtered.length} registros
              </Text>
              <Pagination
                total={totalPages}
                value={safePage}
                onChange={setPage}
                size="sm"
                radius="sm"
                withEdges
              />
            </Group>
          )}
        </Stack>
      </Card>

      <ExecutionLogsModal
        executionId={logsExecutionId}
        opened={logsExecutionId !== null}
        onClose={() => setLogsExecutionId(null)}
      />
    </Stack>
  );
};

export default History;
