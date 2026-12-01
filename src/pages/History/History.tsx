import { useEffect, useMemo, useRef, useState } from 'react';
import { useHistory } from '../../hooks/useHistory';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import { Badge, Button, Card, Center, Group, Loader, Pagination, Progress, Select, Stack, Table, Text, TextInput } from '@mantine/core';
import { CheckCircle2, CircleDashed, Clock, Eye, FileText, History as HistoryIcon, ListTree, RefreshCw, Search, Square, XCircle } from 'lucide-react';
import type { ExecutionSummary } from '../../services/types/history.types';
import { optimizationApi } from '../../services/api/optimizationApi';
import PageHeader from '../../components/ui/PageHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import EmptyState from '../../components/ui/EmptyState';
import ExecutionLogsModal from '../../components/shared/ExecutionLogsModal';

const STATUS_META: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  completed: { label: 'Completado', color: 'green', icon: <CheckCircle2 size={13} /> },
  failed: { label: 'Fallido', color: 'red', icon: <XCircle size={13} /> },
  running: { label: 'En curso', color: 'yellow', icon: <Clock size={13} /> },
  pending: { label: 'En cola', color: 'blue', icon: <CircleDashed size={13} /> },
  cancelled: { label: 'Detenida', color: 'orange', icon: <Square size={13} /> },
  canceled: { label: 'Detenida', color: 'orange', icon: <Square size={13} /> },
  under_review: { label: 'En Revisión', color: 'yellow', icon: <Clock size={13} /> },
  applied: { label: 'Aplicado', color: 'blue', icon: <CheckCircle2 size={13} /> },
  discarded: { label: 'Descartado', color: 'gray', icon: <CircleDashed size={13} /> },
};

const ACTIVE_STATUSES = new Set(['pending', 'running']);
const PAGE_SIZE = 10;

// `execution.mode` en BD puede ser 'individual' | 'map' | 'weighted':
// para el algoritmo ponderado + cromosoma individual el backend guarda
// 'weighted' (alias de 'individual' en el motor v1). NSGA nunca aparece
// aquí — el algoritmo viaja en `algorithm_mode`.
const MODE_LABELS: Record<string, string> = {
  individual: 'Rutas individuales',
  map: 'Mapa de rutas',
  mapa: 'Mapa de rutas',
  weighted: 'Rutas individuales',
};

// Opciones del filtro: el modo en BD mezcla eje cromosoma ('individual' |
// 'map') con el alias 'weighted' (ponderado + cromosoma individual). El
// filtro agrupa por eje cromosoma: "Rutas individuales" incluye weighted.
const MODE_GROUPS: Record<string, string> = {
  individual: 'individual',
  weighted: 'individual',
  map: 'map',
  mapa: 'map',
};

const MODE_FILTER_OPTIONS = [
  { value: 'individual', label: 'Rutas individuales' },
  { value: 'map', label: 'Mapa de rutas' },
];

const ALGORITHM_LABELS: Record<string, string> = {
  weighted: 'Ponderado',
  nsga2: 'NSGA-II',
  nsga3: 'NSGA-III',
};

const getStatusMeta = (status: ExecutionSummary['status']) =>
  STATUS_META[status] ?? { label: status, color: 'gray', icon: <CircleDashed size={13} /> };

const History = () => {
  const { history, isLoading, error, refresh } = useHistory();
  const navigate = useNavigate();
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
                <Table.Th>Algoritmo</Table.Th>
                <Table.Th>Estado</Table.Th>
                <Table.Th>Progreso</Table.Th>
                <Table.Th>Duración</Table.Th>
                <Table.Th>Fitness</Table.Th>
                <Table.Th>Acciones</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {pageRows.map((execution) => {
                const status = getStatusMeta(execution.status);
                const fitness = execution.best_fitness;
                const isActive = ACTIVE_STATUSES.has(execution.status);
                const progress = execution.progress ?? 0;
                const genLabel = execution.current_generation != null && execution.total_generations != null
                  ? ` · gen ${execution.current_generation}/${execution.total_generations}`
                  : '';
                const isFocused = focusId != null && execution.execution_id === focusId;
                return (
                  <Table.Tr
                    key={execution.execution_id}
                    ref={(el) => { rowRefs.current[execution.execution_id] = el; }}
                    style={
                      isFocused
                        ? { background: 'var(--brand-soft)', boxShadow: 'inset 3px 0 0 var(--brand)' }
                        : undefined
                    }
                  >
                    <Table.Td>
                      <Text size="sm" fw={600} ff="monospace">
                        {execution.execution_id.slice(0, 13)}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" c="dimmed">
                        {new Date(execution.timestamp).toLocaleString('es-CO', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge variant="light" color="gray" size="sm" radius="sm">
                        {MODE_LABELS[execution.mode] ?? execution.mode}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" c="dimmed">
                        {execution.algorithm_mode
                          ? (ALGORITHM_LABELS[execution.algorithm_mode] ?? execution.algorithm_mode)
                          : '—'}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge color={status.color} variant="light" size="sm" radius="sm" leftSection={status.icon}>
                        {status.label}
                      </Badge>
                    </Table.Td>
                    <Table.Td w={180}>
                      {isActive ? (
                        <Stack gap={2}>
                          <Progress
                            value={progress}
                            size="sm"
                            radius="sm"
                            animated={execution.status === 'running'}
                            color={execution.status === 'pending' ? 'blue' : 'yellow'}
                          />
                          <Text size="xs" c="dimmed" ff="monospace">
                            {execution.status === 'pending'
                              ? 'en cola…'
                              : `${progress}%${genLabel}`}
                          </Text>
                        </Stack>
                      ) : execution.status === 'completed' ? (
                        <Text size="xs" c="dimmed" ff="monospace">100%</Text>
                      ) : (
                        <Text size="xs" c="dimmed">—</Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" ff="monospace" c="dimmed">
                        {execution.duration_seconds != null ? `${execution.duration_seconds.toFixed(0)}s` : 'N/A'}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      {execution.algorithm_mode === 'nsga2' || execution.algorithm_mode === 'nsga3' ? (
                        // NSGA optimiza el frente de Pareto: el fitness escalar
                        // es un subproducto sin escala comparable — la métrica
                        // real de convergencia es el hipervolumen.
                        <Group gap={6} wrap="nowrap">
                          {execution.hypervolume != null && (
                            <Text size="xs" fw={700} ff="monospace" c="brand">
                              HV {execution.hypervolume.toFixed(3)}
                            </Text>
                          )}
                          {fitness != null && (
                            <Text size="xs" c="dimmed" ff="monospace">
                              f {fitness.toFixed(3)}
                            </Text>
                          )}
                          {execution.hypervolume == null && fitness == null && (
                            <Text size="sm" c="dimmed">N/A</Text>
                          )}
                        </Group>
                      ) : fitness != null ? (
                        <Group gap="xs" wrap="nowrap">
                          <div className="fitness-meter">
                            <span style={{ width: `${Math.min(100, Math.max(4, fitness * 100))}%` }} />
                          </div>
                          <Text size="xs" fw={600} ff="monospace">
                            {fitness.toFixed(3)}
                          </Text>
                        </Group>
                      ) : (
                        <Text size="sm" c="dimmed">N/A</Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Group gap="xs" wrap="nowrap">
                        <Button
                          size="compact-sm"
                          variant="subtle"
                          leftSection={<ListTree size={14} />}
                          onClick={() => setLogsExecutionId(execution.execution_id)}
                        >
                          Logs
                        </Button>
                        {isActive && (
                          <Button
                            size="compact-sm"
                            variant="light"
                            color="red"
                            leftSection={<Square size={14} />}
                            loading={cancellingId === execution.execution_id}
                            onClick={() => handleCancel(execution.execution_id)}
                          >
                            Detener
                          </Button>
                        )}
                        <Button
                          size="compact-sm"
                          variant="filled"
                          leftSection={<Eye size={14} />}
                          onClick={() => navigate(`/results/${execution.execution_id}`)}
                        >
                          Detalles
                        </Button>
                        <Button
                          size="compact-sm"
                          variant="light"
                          leftSection={<RefreshCw size={14} />}
                          onClick={() => navigate('/retrain', { state: { selectedExecutionId: execution.execution_id } })}
                        >
                          Reentrenar
                        </Button>
                        <Button
                          size="compact-sm"
                          variant="subtle"
                          leftSection={<FileText size={14} />}
                          onClick={() => navigate('/reports', { state: { selectedExecutionId: execution.execution_id } })}
                        >
                          Informe
                        </Button>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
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
