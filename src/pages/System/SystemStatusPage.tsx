import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  NumberInput,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Switch,
  Table,
  Text,
} from '@mantine/core';
import {
  Activity,
  Cpu,
  Gauge,
  HardDrive,
  MemoryStick,
  PlugZap,
  RefreshCw,
  Save,
  Server,
  Users,
  WifiOff,
} from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import SectionHeader from '../../components/ui/SectionHeader';
import { useSystemStatus } from '../../hooks/useSystemStatus';

const POLL_HINT = 'Actualización automática cada ~10s vía WebSocket';

type ConfigValue = number | boolean | string | null;
type ConfigForm = Record<string, ConfigValue>;

const meterColor = (pct: number) =>
  pct >= 90 ? 'red' : pct >= 70 ? 'yellow' : 'brand';

const GaugeCard = ({
  icon,
  label,
  pct,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  pct: number;
  detail: string;
}) => {
  const value = Math.min(100, Math.max(0, pct));
  return (
    <Card withBorder padding="lg" radius="lg" h="100%">
      <Stack gap="md">
        <Group justify="space-between" wrap="nowrap">
          <Group gap={8} wrap="nowrap">
            <span style={{ color: 'var(--mantine-color-dimmed)', display: 'inline-flex' }}>{icon}</span>
            <Text size="sm" fw={600}>{label}</Text>
          </Group>
          <Text size="lg" fw={800} ff="monospace" c={meterColor(value)}>
            {value.toFixed(0)}%
          </Text>
        </Group>
        <Progress value={value} size="lg" radius="xl" color={meterColor(value)} />
        <Text size="xs" c="dimmed">{detail}</Text>
      </Stack>
    </Card>
  );
};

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

const SystemStatusPage = () => {
  const { snapshot, connected, attempt, saveConfig } = useSystemStatus();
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

  const fmtMb = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb.toFixed(0)} MB`);

  const resources = snapshot?.resources;
  const pool = snapshot?.pool;
  const monitor = snapshot?.monitor;
  const executions = snapshot?.executions ?? [];

  const boolVal = (key: string, fallback = false) =>
    typeof form?.[key] === 'boolean' ? (form[key] as boolean) : fallback;
  const numVal = (key: string) =>
    typeof form?.[key] === 'number' ? (form[key] as number) : null;

  return (
    <Stack gap="xl">
      <PageHeader
        title="Estado del Sistema"
        description={POLL_HINT}
        actions={
          <Badge
            variant="light"
            color={connected ? 'green' : 'gray'}
            leftSection={connected ? <PlugZap size={11} /> : <WifiOff size={11} />}
          >
            {connected ? 'En vivo' : `Reconectando… (intento ${attempt})`}
          </Badge>
        }
      />

      {!snapshot ? (
        <SimpleGrid cols={{ base: 1, md: 3 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} height={120} radius="lg" />
          ))}
        </SimpleGrid>
      ) : (
        <>
          {/* Recursos del servidor */}
          <SimpleGrid cols={{ base: 1, md: 3 }}>
            <GaugeCard
              icon={<Cpu size={16} />}
              label="CPU"
              pct={resources?.cpu_usage ?? 0}
              detail="Uso instantáneo del procesador del servidor"
            />
            <GaugeCard
              icon={<MemoryStick size={16} />}
              label="Memoria"
              pct={resources?.memory_usage ?? 0}
              detail={resources
                ? `${fmtMb(resources.memory_used_mb)} de ${fmtMb(resources.memory_total_mb)} en uso`
                : 'Sin datos'}
            />
            <GaugeCard
              icon={<HardDrive size={16} />}
              label="Disco"
              pct={resources?.disk_usage ?? 0}
              detail={resources
                ? `${resources.disk_used_gb.toFixed(0)} GB de ${resources.disk_total_gb.toFixed(0)} GB usados`
                : 'Sin datos'}
            />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, lg: 2 }}>
            {/* Pool de workers */}
            <Card withBorder padding="lg" radius="lg">
              <Stack gap="md">
                <SectionHeader
                  title="Pool de Workers"
                  description="Leases de paralelismo compartidos entre ejecuciones"
                  icon={<Users size={18} />}
                />
                <SimpleGrid cols={3}>
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase">Total</Text>
                    <Text size="xl" fw={800} ff="monospace">{pool?.total ?? '—'}</Text>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase">Ocupados</Text>
                    <Text size="xl" fw={800} ff="monospace" c="yellow">{pool?.held ?? '—'}</Text>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase">Libres</Text>
                    <Text size="xl" fw={800} ff="monospace" c="green">{pool?.free ?? '—'}</Text>
                  </div>
                </SimpleGrid>
                {(pool?.leases?.length ?? 0) > 0 ? (
                  <Group gap={6}>
                    {pool!.leases.map((l, i) => (
                      <Badge
                        key={`${l.slot}-${i}`}
                        variant="light"
                        color="brand"
                        title={`slot ${l.slot} · pid ${l.pid} · ${l.age_seconds ?? '?'}s`}
                      >
                        W{l.slot ?? '?'} · {l.owner}
                      </Badge>
                    ))}
                  </Group>
                ) : (
                  <Text size="xs" c="dimmed">Sin leases activos — el pool está libre.</Text>
                )}
              </Stack>
            </Card>

            {/* Monitor de recursos */}
            <Card withBorder padding="lg" radius="lg">
              <Stack gap="md">
                <SectionHeader
                  title="Monitor de Recursos"
                  description="Ajuste dinámico de workers según CPU/RAM"
                  icon={<Gauge size={18} />}
                />
                <Group gap="lg">
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase">Estado</Text>
                    <Badge color={monitor?.running ? 'green' : 'gray'} variant="light">
                      {monitor?.running ? 'Activo' : 'Detenido'}
                    </Badge>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase">Workers ajustados</Text>
                    <Text size="xl" fw={800} ff="monospace">
                      {monitor?.adjusted_workers ?? '—'}
                    </Text>
                  </div>
                  <div>
                    <Text size="xs" c="dimmed" tt="uppercase">Dinámico</Text>
                    <Badge
                      color={boolVal('enable_dynamic_workers') ? 'green' : 'gray'}
                      variant="light"
                    >
                      {boolVal('enable_dynamic_workers') ? 'Activo' : 'Inactivo'}
                    </Badge>
                  </div>
                </Group>
                <Text size="xs" c="dimmed">
                  El monitor reduce workers si CPU/RAM superan los umbrales y los
                  aumenta cuando el uso baja. El ajuste se publica a las ejecuciones
                  en curso cada ciclo.
                </Text>
              </Stack>
            </Card>
          </SimpleGrid>

          {/* Ejecuciones activas */}
          <Card withBorder padding="lg" radius="lg">
            <Stack gap="md">
              <SectionHeader
                title="Ejecuciones Activas"
                description="Monitoreo por ejecución: progreso y workers asignados"
                icon={<Activity size={18} />}
              />
              {executions.length === 0 ? (
                <Text size="sm" c="dimmed">No hay ejecuciones en curso.</Text>
              ) : (
                <Table striped highlightOnHover>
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
                          <Text size="sm" ff="monospace">{e.execution_id}</Text>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm">{e.mode ?? '—'}</Text>
                        </Table.Td>
                        <Table.Td>
                          <Badge
                            size="sm"
                            variant="light"
                            color={e.status === 'running' ? 'green' : 'yellow'}
                          >
                            {e.status}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <Group gap="xs" wrap="nowrap" w={160}>
                            <Progress
                              value={e.progress ?? 0}
                              size="sm"
                              radius="xl"
                              style={{ flex: 1 }}
                            />
                            <Text size="xs" ff="monospace">{e.progress ?? 0}%</Text>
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
            </Stack>
          </Card>

          {/* Configuración de workers */}
          <Card withBorder padding="lg" radius="lg">
            <Stack gap="lg">
              <SectionHeader
                title="Configuración de Workers"
                description="Se aplica en caliente: pool de leases, dispatcher y monitor la leen del archivo compartido"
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
                      Guardar
                    </Button>
                  </Group>
                }
              />

              {saveError && (
                <Alert color="red" variant="light">{saveError}</Alert>
              )}
              {savedOk && (
                <Alert color="green" variant="light">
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
                <>
                  <div>
                    <Text size="sm" fw={700} mb="sm">Pool y concurrencia</Text>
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
                    <Text size="sm" fw={700} mb="sm">Monitor de recursos</Text>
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
                    <Text size="sm" fw={700} mb="sm">Throttle y logging</Text>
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
                </>
              )}
            </Stack>
          </Card>
        </>
      )}
    </Stack>
  );
};

export default SystemStatusPage;
