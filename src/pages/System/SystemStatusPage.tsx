import { useMemo, useState } from 'react';
import { Alert, Badge, Button, Group, SimpleGrid, Skeleton, Stack, Text } from '@mantine/core';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/ui/PageHeader';
import { useSystemStatus } from '../../hooks/useSystemStatus';
import ActiveExecutionsTable from './ActiveExecutionsTable';
import PoolMonitorCards from './PoolMonitorCards';
import TelemetryCards from './TelemetryCards';
import WorkerConfigForm, { type WorkerConfigFormProps } from './WorkerConfigForm';
import { LiveDot } from './statusShared';
import { fmtTime, type ConfigForm, type ConfigValue } from './statusShared.constants';
import type { WorkerConfigResponse } from '../../services/types/system.types';

const SystemStatusPage = () => {
  const { snapshot, setSnapshot, history, connected, attempt, lastUpdate, saveConfig } = useSystemStatus();
  const [form, setForm] = useState<ConfigForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);
  // null = derivar del formulario (% si no hay límite en MB configurado).
  const [ramModeOverride, setRamModeOverride] = useState<'percent' | 'mb' | null>(null);

  // "Personalizado" = el valor efectivo difiere del default de env.
  // (overrides solo lista claves presentes en el archivo: tras un guardado
  // completo TODAS estarían marcadas aunque valgan lo mismo que el default.)
  const config = snapshot?.config;
  const customizedKeys = useMemo(() => {
    const effective = config?.effective ?? {};
    const defaults = config?.defaults ?? {};
    return new Set(
      Object.keys(effective).filter((k) => effective[k] !== defaults[k])
    );
  }, [config]);

  // Inicializar el formulario con la primera config efectiva recibida
  // (patrón "adjust state during render": sin efecto ni cascada).
  const effectiveConfig = snapshot?.config.effective;
  if (form === null && effectiveConfig) {
    setForm({ ...effectiveConfig });
  }

  const applyEffective = (res: WorkerConfigResponse) => {
    setForm({ ...res.effective });
    setRamModeOverride(null);
    setSavedOk(true);
    // El PUT devuelve config + pool ya recalculados: actualizar ambos al
    // instante sin esperar al próximo snapshot WS (~4s).
    setSnapshot((prev) =>
      prev
        ? {
            ...prev,
            config: {
              effective: res.effective,
              overrides: res.overrides,
              defaults: res.defaults ?? prev.config.defaults,
            },
            ...(res.pool ? { pool: res.pool } : {}),
          }
        : prev
    );
  };

  const runSave = async (payload: ConfigForm) => {
    setSaving(true);
    setSaveError(null);
    setSavedOk(false);
    try {
      applyEffective(await saveConfig(payload));
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const setField = (key: string, value: ConfigValue) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setSavedOk(false);
  };

  const handleSave = async () => {
    if (!form) return;
    await runSave(form);
  };

  const handleResetAll = async () => {
    if (!form) return;
    const resets = Object.fromEntries(Object.keys(form).map((k) => [k, null]));
    await runSave(resets);
  };

  const resources = snapshot?.resources;
  const pool = snapshot?.pool;
  const monitor = snapshot?.monitor;
  const executions = snapshot?.executions ?? [];

  // Límite de RAM como variante excluyente: % del total o MB absolutos.
  // Solo una queda como override; la otra vuelve al default de .env.
  const numVal = (key: string) =>
    typeof form?.[key] === 'number' ? (form[key] as number) : null;
  const ramMode = ramModeOverride ?? (numVal('max_memory_mb') != null ? 'mb' : 'percent');
  const setRamMode = (mode: 'percent' | 'mb') => {
    setRamModeOverride(mode);
    setField(mode === 'mb' ? 'max_memory_percent' : 'max_memory_mb', null);
  };

  const formProps: WorkerConfigFormProps = {
    form,
    customizedKeys,
    saving,
    saveError,
    savedOk,
    ramMode,
    setField,
    setRamMode,
    onSave: handleSave,
    onResetAll: handleResetAll,
  };

  return (
    <Stack gap="xl">
      <PageHeader
        title="Centro de Operaciones"
        description="Telemetría del servidor de optimización en vivo"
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
          {!connected && (
            <Alert color="yellow" variant="light">
              Conexión perdida — mostrando los últimos datos recibidos. Se
              reconectará automáticamente.
            </Alert>
          )}

          <TelemetryCards resources={resources} history={history} />
          <PoolMonitorCards
            pool={pool}
            monitor={monitor}
            dynamicWorkers={form?.enable_dynamic_workers === true}
          />
          <ActiveExecutionsTable executions={executions} />
          <WorkerConfigForm {...formProps} />
        </>
      )}
    </Stack>
  );
};

export default SystemStatusPage;
