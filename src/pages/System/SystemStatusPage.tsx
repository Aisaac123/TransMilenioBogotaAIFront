import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  NumberInput,
  SimpleGrid,
  Skeleton,
  Stack,
  Switch,
  Table,
  Text,
} from '@mantine/core';
import {
  Activity,
  ArrowRight,
  Cpu,
  Gauge,
  HardDrive,
  MemoryStick,
  RefreshCw,
  Save,
  Server,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import { useSystemStatus } from '../../hooks/useSystemStatus';
import { ResourceDial } from './ResourceDial';
import { WorkerPoolGrid } from './WorkerPoolGrid';
import type { SystemResources } from '../../services/types/system.types';

type ConfigValue = number | boolean | string | null;
type ConfigForm = Record<string, ConfigValue>;

const fmtMb = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(0)} MB`);
const fmtTime = (ts: number | null) =>
  ts ? new Date(ts).toLocaleTimeString('es-CO', { hour12: false }) : '—';

const STATUS_COLOR: Record<string, string> = {
  running: 'green',
  pending: 'yellow',
  completed: 'blue',
  failed: 'red',
  cancelled: 'gray',
  canceled: 'gray',
};

const STATUS_LABELS: Record<string, string> = {
  running: 'En curso',
  pending: 'En cola',
  completed: 'Completada',
  failed: 'Fallida',
  cancelled: 'Cancelada',
  canceled: 'Cancelada',
};

/** Punto pulsante para el indicador "en vivo". */
const LiveDot = ({ on }: { on: boolean }) => (
  <span
    style={{
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: on ? 'var(--brand)' : 'var(--mantine-color-dimmed)',
      boxShadow: on ? '0 0 10px var(--brand-glow)' : 'none',
      animation: on ? 'live-pulse 1.6s ease-in-out infinite' : 'none',
      display: 'inline-block',
    }}
  />
);

const Field = ({
  label,
  hint,
  children,
  overridden,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  overridden?: boolean;
}) => (
  <div>
    <Group gap={6} mb={4} wrap="nowrap">
      <Text size="sm" fw={600}>{label}</Text>
      {overridden && <Badge size="xs" variant="light" color="brand">personalizado</Badge>}
    </Group>
    {children}
    {hint && <Text size="xs" c="dimmed" mt={2}>{hint}</Text>}
  </div>
);

const BoolField = ({
  label,
  hint,
  value,
  overridden,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  overridden?: boolean;
  onChange: (v: boolean) => void;
}) => (
  <Field label={label} hint={hint} overridden={overridden}>
    <Switch checked={value} onChange={(e) => onChange(e.currentTarget.checked)} size="sm" />
  </Field>
);

const NumField = ({
  label,
  hint,
  value,
  overridden,
  onChange,
  min,
  max,
  step,
}: {
  label: string;
  hint?: string;
  value: number | null;
  overridden?: boolean;
  onChange: (v: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
}) => (
  <Field label={label} hint={hint} overridden={overridden}>
    <NumberInput
      size="sm"
      value={value ?? ''}
      onChange={(v) => onChange(v === '' ? null : Number(v))}
      min={min}
      max={max}
      step={step}
      allowDecimal={step !== undefined && step < 1}
      hideControls
    />
  </Field>
);

const Stat = ({ label, value, accent }: { label: string; value: React.ReactNode; accent?: string }) => (
  <div>
    <Text size="xs" c="dimmed" tt="uppercase" lts={0.8}>{label}</Text>
    <Text size="xl" fw={800} ff="monospace" c={accent ?? 'inherit'} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {value}
    </Text>
  </div>
);

const SystemStatusPage = () => {
  const { snapshot, history, connected, attempt, lastUpdate, saveConfig } = useSystemStatus();
  const [form, setForm] = useState<ConfigForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);

  const overrides = snapshot?.config.overrides ?? {};

  // Inicializar el formulario con la primera config efectiva recibida
  // (patrón "adjust state during render": sin efecto ni cascada).
  const effectiveConfig = snapshot?.config.effective;
  if (form === null && effectiveConfig) {
    setForm({ ...effectiveConfig });
  }

  const setField = (key: string, value: ConfigValue) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSavedOk(false);
  };

  const isOverridden = (key: string) => key in overrides;

  const handleSave = async () => {
    if (!form) return;
    setSaving(true);
    setSaveError(null);
    setSavedOk(false);
    try {
      const res = await saveConfig(form);
      setForm({ ...res.effective });
      setSavedOk(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleResetAll = async () => {
    if (!form) return;
    setSaving(true);
    setSaveError(null);
    try {
      const resets = Object.fromEntries(Object.keys(form).map((k) => [k, null]));
      const res = await saveConfig(resets);
      setForm({ ...res.effective });
      setSavedOk(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Error al restablecer');
    } finally {
      setSaving(false);
    }
  };

  const resources = snapshot?.resources;
  const pool = snapshot?.pool;
  const monitor = snapshot?.monitor;
  const executions = snapshot?.executions ?? [];

  const boolVal = (key: string, fallback = false) =>
    typeof form?.[key] === 'boolean' ? (form[key] as boolean) : fallback;
  const numVal = (key: string) =>
    typeof form?.[key] === 'number' ? (form[key] as number) : null;

  const dialPick = (key: 'cpu_usage' | 'memory_usage' | 'disk_usage') =>
    (r: SystemResources) => r[key];

  return (
    <Stack gap="xl">
      <PageHeader
        title="Centro de Operaciones"
        description="Telemetría del servidor de optimización en vivo · actualiza cada ~10s por WebSocket"
        actions={
          <Group gap="sm" wrap="nowrap">
            {lastUpdate && (
              <Text size="xs" c="dimmed" ff="monospace">
                sync {fmtTime(lastUpdate)}
              </Text>
            )}
            <Badge
              variant="light"
              color={connected ? 'brand' : 'gray'}
              leftSection={<LiveDot on={connected} />}
              radius="sm"
            >
              {connected ? 'EN VIVO' : `Reconectando… (${attempt})`}
            </Badge>
            <Button
              component={Link}
              to="/dashboard"
              variant="subtle"
              size="compact-sm"
              rightSection={<ArrowRight size={14} />}
            >
              Dashboard
            </Button>
          </Group>
        }
      />

      {!snapshot ? (
        <SimpleGrid cols={{ base: 1, sm: 3 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} height={230} radius="lg" />
          ))}
        </SimpleGrid>
      ) : (
        <>
          {/* ── Telemetría: diales + sparklines ─────────────────────── */}
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg">
            <Card withBorder padding="xl" radius="lg" style={{ position: 'relative', overflow: 'hidden' }}>
              <Group gap={8} mb="md">
                <Cpu size={15} style={{ color: 'var(--mantine-color-dimmed)' }} />
                <Text size="sm" fw={700}>Procesador</Text>
              </Group>
              <ResourceDial
                label="CPU"
                value={resources?.cpu_usage ?? 0}
                detail="Uso instantáneo del host"
                history={history}
                pick={dialPick('cpu_usage')}
              />
            </Card>

            <Card withBorder padding="xl" radius="lg" style={{ position: 'relative', overflow: 'hidden' }}>
              <Group gap={8} mb="md">
                <MemoryStick size={15} style={{ color: 'var(--mantine-color-dimmed)' }} />
                <Text size="sm" fw={700}>Memoria RAM</Text>
              </Group>
              <ResourceDial
                label="RAM"
                value={resources?.memory_usage ?? 0}
                detail={resources
                  ? `${fmtMb(resources.memory_used_mb)} de ${fmtMb(resources.memory_total_mb)}`
                  : 'Sin datos'}
                history={history}
                pick={dialPick('memory_usage')}
              />
            </Card>

            <Card withBorder padding="xl" radius="lg" style={{ position: 'relative', overflow: 'hidden' }}>
              <Group gap={8} mb="md">
                <HardDrive size={15} style={{ color: 'var(--mantine-color-dimmed)' }} />
                <Text size="sm" fw={700}>Almacenamiento</Text>
              </Group>
              <ResourceDial
                label="Disco"
                value={resources?.disk_usage ?? 0}
                detail={resources
                  ? `${resources.disk_used_gb.toFixed(0)} GB de ${resources.disk_total_gb.toFixed(0)} GB`
                  : 'Sin datos'}
                history={history}
                pick={dialPick('disk_usage')}
              />
            </Card>
          </SimpleGrid>

          {/* ── Pool + Monitor ─────────────────────────────────────── */}
          <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
            <Card withBorder padding="xl" radius="lg">
              <SectionHeader
                title="Pool de Workers"
                description="Leases de paralelismo compartidos entre ejecuciones"
                icon={<Zap size={18} />}
              />
              <Divider my="md" />
              {pool && <WorkerPoolGrid pool={pool} />}
              <SimpleGrid cols={3} mt="lg">
                <Stat label="Total" value={pool?.total ?? '—'} />
                <Stat label="Ocupados" value={pool?.held ?? '—'} accent="yellow" />
                <Stat label="Libres" value={pool?.free ?? '—'} accent="var(--brand)" />
              </SimpleGrid>
            </Card>

            <Card withBorder padding="xl" radius="lg">
              <SectionHeader
                title="Monitor de Recursos"
                description="Ajuste dinámico de workers según CPU/RAM"
                icon={<Gauge size={18} />}
              />
              <Divider my="md" />
              <Group gap="xl" mb="md">
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase" lts={0.8}>Estado</Text>
                  <Group gap={8} mt={4}>
                    <LiveDot on={monitor?.running ?? false} />
                    <Text size="sm" fw={700}>{monitor?.running ? 'Activo' : 'Detenido'}</Text>
                  </Group>
                </div>
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase" lts={0.8}>Workers ajustados</Text>
                  <Text
                    size="xl"
                    fw={800}
                    ff="monospace"
                    mt={4}
                    style={{
                      fontVariantNumeric: 'tabular-nums',
                      color: monitor?.adjusted_workers != null ? 'var(--brand)' : undefined,
                    }}
                  >
                    {monitor?.adjusted_workers ?? '—'}
                  </Text>
                </div>
                <div>
                  <Text size="xs" c="dimmed" tt="uppercase" lts={0.8}>Dinámico</Text>
                  <Badge
                    mt={6}
                    color={boolVal('enable_dynamic_workers') ? 'brand' : 'gray'}
                    variant="light"
                  >
                    {boolVal('enable_dynamic_workers') ? 'Activo' : 'Inactivo'}
                  </Badge>
                </div>
              </Group>
              <Text size="xs" c="dimmed" lh={1.6}>
                Reduce workers si CPU/RAM superan los umbrales y los aumenta cuando
                el uso baja. El ajuste se publica a las ejecuciones en curso cada ciclo.
              </Text>
            </Card>
          </SimpleGrid>

          {/* ── Ejecuciones activas ────────────────────────────────── */}
          <Card withBorder padding="xl" radius="lg">
            <SectionHeader
              title="Ejecuciones Activas"
              description="Monitoreo por ejecución: progreso y workers asignados en tiempo real"
              icon={<Activity size={18} />}
            />
            <Divider my="md" />
            {executions.length === 0 ? (
              <Text size="sm" c="dimmed" ta="center" py="xl">
                No hay ejecuciones en curso — el pool está en espera.
              </Text>
            ) : (
              <Table highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>Ejecución</Table.Th>
                    <Table.Th>Modo</Table.Th>
                    <Table.Th>Estado</Table.Th>
                    <Table.Th>Progreso</Table.Th>
                    <Table.Th>Generación</Table.Th>
                    <Table.Th>Workers</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {executions.map((e) => (
                    <Table.Tr key={e.execution_id}>
                      <Table.Td>
                        <Text size="sm" ff="monospace" fw={600}>{e.execution_id.slice(0, 8)}…</Text>
                      </Table.Td>
                      <Table.Td>
                        <Text size="sm" c="dimmed">{e.mode ?? '—'}</Text>
                      </Table.Td>
                      <Table.Td>
                        <Badge size="sm" variant="dot" color={STATUS_COLOR[e.status] ?? 'gray'}>
                          {STATUS_LABELS[e.status] ?? e.status}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Group gap="xs" wrap="nowrap" w={170}>
                          <div
                            style={{
                              flex: 1,
                              height: 6,
                              borderRadius: 3,
                              background: 'var(--mantine-color-default-hover)',
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                width: `${e.progress ?? 0}%`,
                                height: '100%',
                                borderRadius: 3,
                                background: 'var(--brand)',
                                transition: 'width 0.6s ease',
                                boxShadow: '0 0 8px var(--brand-glow)',
                              }}
                            />
                          </div>
                          <Text size="xs" ff="monospace" w={36} ta="right">
                            {e.progress ?? 0}%
                          </Text>
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <Text size="sm" ff="monospace">
                          {e.current_generation != null
                            ? `${e.current_generation}/${e.total_generations ?? '?'}`
                            : '—'}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <Text size="sm" ff="monospace">
                          {e.workers_held != null
                            ? `${e.workers_held}/${e.workers_desired ?? '?'}`
                            : '—'}
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
          </Card>

          {/* ── Configuración ──────────────────────────────────────── */}
          <Card withBorder padding="xl" radius="lg">
            <SectionHeader
              title="Configuración de Workers"
              description="Se aplica en caliente: el pool, el dispatcher y el monitor leen el archivo compartido"
              icon={<Server size={18} />}
              action={
                <Group gap="xs">
                  <Button
                    size="compact-sm"
                    variant="light"
                    color="red"
                    leftSection={<RefreshCw size={14} />}
                    onClick={handleResetAll}
                    loading={saving}
                  >
                    Restablecer todo
                  </Button>
                  <Button
                    size="compact-sm"
                    leftSection={<Save size={14} />}
                    onClick={handleSave}
                    loading={saving}
                  >
                    Guardar cambios
                  </Button>
                </Group>
              }
            />
            <Divider my="md" />

            {saveError && <Alert color="red" variant="light" mb="md">{saveError}</Alert>}
            {savedOk && (
              <Alert color="green" variant="light" mb="md">
                Configuración guardada; se aplica en el próximo ciclo del monitor (~10s).
              </Alert>
            )}

            {!form ? (
              <SimpleGrid cols={{ base: 1, md: 3 }}>
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} height={64} radius="md" />
                ))}
              </SimpleGrid>
            ) : (
              <Stack gap="xl">
                <div>
                  <Group gap={8} mb="sm">
                    <Text size="sm" fw={700}>Pool y concurrencia</Text>
                    <Badge size="xs" variant="light" color="gray">dispatcher</Badge>
                  </Group>
                  <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
                    <NumField
                      label="Workers totales del pool"
                      hint="Tamaño máximo de leases compartidos (vacío = env/cpu)"
                      value={numVal('pool_workers')}
                      overridden={isOverridden('pool_workers')}
                      onChange={(v) => setField('pool_workers', v)}
                      min={1} max={1024}
                    />
                    <NumField
                      label="Ejecuciones simultáneas"
                      hint="Procesos AG en paralelo en el dispatcher"
                      value={numVal('max_concurrent_executions')}
                      overridden={isOverridden('max_concurrent_executions')}
                      onChange={(v) => setField('max_concurrent_executions', v)}
                      min={1} max={64}
                    />
                    <NumField
                      label="Workers mínimos (dinámico)"
                      value={numVal('min_workers')}
                      overridden={isOverridden('min_workers')}
                      onChange={(v) => setField('min_workers', v)}
                      min={1} max={1024}
                    />
                    <NumField
                      label="Workers máximos (dinámico)"
                      value={numVal('max_workers')}
                      overridden={isOverridden('max_workers')}
                      onChange={(v) => setField('max_workers', v)}
                      min={1} max={1024}
                    />
                  </SimpleGrid>
                </div>

                <div>
                  <Group gap={8} mb="sm">
                    <Text size="sm" fw={700}>Monitor de recursos</Text>
                    <Badge size="xs" variant="light" color="gray">ajuste automático</Badge>
                  </Group>
                  <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
                    <BoolField
                      label="Monitoreo activo"
                      hint="Proceso que ajusta workers según CPU/RAM"
                      value={boolVal('enable_monitoring', true)}
                      overridden={isOverridden('enable_monitoring')}
                      onChange={(v) => setField('enable_monitoring', v)}
                    />
                    <BoolField
                      label="Workers dinámicos"
                      hint="El ajuste del monitor limita a las ejecuciones que lo activen"
                      value={boolVal('enable_dynamic_workers')}
                      overridden={isOverridden('enable_dynamic_workers')}
                      onChange={(v) => setField('enable_dynamic_workers', v)}
                    />
                    <NumField
                      label="Intervalo de monitoreo (s)"
                      value={numVal('monitoring_interval')}
                      overridden={isOverridden('monitoring_interval')}
                      onChange={(v) => setField('monitoring_interval', v)}
                      min={1} max={3600}
                    />
                    <NumField
                      label="Cooldown de ajuste (s)"
                      value={numVal('adjustment_cooldown')}
                      overridden={isOverridden('adjustment_cooldown')}
                      onChange={(v) => setField('adjustment_cooldown', v)}
                      min={0} max={3600}
                    />
                    <NumField
                      label="CPU ideal %"
                      value={numVal('ideal_cpu_percent')}
                      overridden={isOverridden('ideal_cpu_percent')}
                      onChange={(v) => setField('ideal_cpu_percent', v)}
                      min={1} max={100} step={0.5}
                    />
                    <NumField
                      label="CPU máxima %"
                      value={numVal('max_cpu_percent')}
                      overridden={isOverridden('max_cpu_percent')}
                      onChange={(v) => setField('max_cpu_percent', v)}
                      min={1} max={100} step={0.5}
                    />
                    <NumField
                      label="RAM ideal %"
                      value={numVal('ideal_memory_percent')}
                      overridden={isOverridden('ideal_memory_percent')}
                      onChange={(v) => setField('ideal_memory_percent', v)}
                      min={1} max={100} step={0.5}
                    />
                    <NumField
                      label="RAM máxima %"
                      value={numVal('max_memory_percent')}
                      overridden={isOverridden('max_memory_percent')}
                      onChange={(v) => setField('max_memory_percent', v)}
                      min={1} max={100} step={0.5}
                    />
                    <NumField
                      label="RAM máxima (MB)"
                      hint="Vacío = sin límite por MB"
                      value={numVal('max_memory_mb')}
                      overridden={isOverridden('max_memory_mb')}
                      onChange={(v) => setField('max_memory_mb', v)}
                      min={1}
                    />
                    <NumField
                      label="Umbral consecutivo"
                      hint="Muestras seguidas antes de ajustar"
                      value={numVal('consecutive_threshold')}
                      overridden={isOverridden('consecutive_threshold')}
                      onChange={(v) => setField('consecutive_threshold', v)}
                      min={1} max={100}
                    />
                  </SimpleGrid>
                </div>

                <div>
                  <Group gap={8} mb="sm">
                    <Text size="sm" fw={700}>Throttle y logging</Text>
                    <Badge size="xs" variant="light" color="gray">protección</Badge>
                  </Group>
                  <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }}>
                    <BoolField
                      label="Throttle al límite"
                      hint="Las ejecuciones reducen ritmo si CPU/RAM superan el máximo"
                      value={boolVal('throttle_on_limit', true)}
                      overridden={isOverridden('throttle_on_limit')}
                      onChange={(v) => setField('throttle_on_limit', v)}
                    />
                    <NumField
                      label="Factor de throttle"
                      value={numVal('throttle_factor')}
                      overridden={isOverridden('throttle_factor')}
                      onChange={(v) => setField('throttle_factor', v)}
                      min={0.01} max={1} step={0.05}
                    />
                    <NumField
                      label="Umbral uso prolongado (s)"
                      value={numVal('prolonged_usage_threshold')}
                      overridden={isOverridden('prolonged_usage_threshold')}
                      onChange={(v) => setField('prolonged_usage_threshold', v)}
                      min={0} max={86400}
                    />
                    <BoolField
                      label="Log de recursos"
                      value={boolVal('log_resource_usage', true)}
                      overridden={isOverridden('log_resource_usage')}
                      onChange={(v) => setField('log_resource_usage', v)}
                    />
                    <NumField
                      label="Intervalo de log (s)"
                      value={numVal('log_interval')}
                      overridden={isOverridden('log_interval')}
                      onChange={(v) => setField('log_interval', v)}
                      min={1} max={86400}
                    />
                  </SimpleGrid>
                </div>
              </Stack>
            )}
          </Card>
        </>
      )}
    </Stack>
  );
};

export default SystemStatusPage;
