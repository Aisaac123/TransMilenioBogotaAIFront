import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Divider,
  Group,
  NumberInput,
  SegmentedControl,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
} from '@mantine/core';
import { RefreshCw, Save, Server } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';
import { NumField, ToggleRow } from './statusShared';
import type { ConfigForm, ConfigValue } from './statusShared.constants';

export interface WorkerConfigFormProps {
  form: ConfigForm | null;
  /** Claves cuyo valor efectivo difiere del default de env. */
  customizedKeys: ReadonlySet<string>;
  saving: boolean;
  saveError: string | null;
  savedOk: boolean;
  ramMode: 'percent' | 'mb';
  setField: (key: string, value: ConfigValue) => void;
  setRamMode: (mode: 'percent' | 'mb') => void;
  onSave: () => void;
  onResetAll: () => void;
}

/**
 * Formulario de configuración de workers del sistema. Los campos numéricos
 * condicionales fluyen en una sola grilla según los toggles activos.
 */
const WorkerConfigForm = ({
  form,
  customizedKeys,
  saving,
  saveError,
  savedOk,
  ramMode,
  setField,
  setRamMode,
  onSave,
  onResetAll,
}: WorkerConfigFormProps) => {
  const isOverridden = (key: string) => customizedKeys.has(key);
  const boolVal = (key: string, fallback = false) =>
    typeof form?.[key] === 'boolean' ? (form[key] as boolean) : fallback;
  const numVal = (key: string) =>
    typeof form?.[key] === 'number' ? (form[key] as number) : null;

  return (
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
              onClick={onResetAll}
              loading={saving}
            >
              Restablecer todo
            </Button>
            <Button
              size="compact-sm"
              leftSection={<Save size={14} />}
              onClick={onSave}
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
          Configuración guardada — el pool se actualiza al instante; el monitor la aplica en su próximo ciclo (~10s).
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
            </SimpleGrid>
          </div>

          <div>
            <Group gap={8} mb="sm">
              <Text size="sm" fw={700}>Monitor y protecciones</Text>
              <Badge size="xs" variant="light" color="gray">se aplica en caliente</Badge>
            </Group>
            <Box
              mb="md"
              style={{
                border: '1px solid var(--mantine-color-default-border)',
                borderRadius: 'var(--mantine-radius-md)',
                overflow: 'hidden',
              }}
            >
              <ToggleRow
                label="Monitoreo activo"
                hint="Ajusta workers según CPU/RAM en segundo plano"
                checked={boolVal('enable_monitoring', true)}
                overridden={isOverridden('enable_monitoring')}
                onChange={(v) => setField('enable_monitoring', v)}
              />
              <ToggleRow
                label="Workers dinámicos"
                hint="El ajuste del monitor limita a las ejecuciones que lo activen"
                checked={boolVal('enable_dynamic_workers')}
                overridden={isOverridden('enable_dynamic_workers')}
                onChange={(v) => setField('enable_dynamic_workers', v)}
              />
              <ToggleRow
                label="Throttle al límite"
                hint="Las ejecuciones reducen ritmo si CPU/RAM superan el máximo"
                checked={boolVal('throttle_on_limit', true)}
                overridden={isOverridden('throttle_on_limit')}
                onChange={(v) => setField('throttle_on_limit', v)}
              />
              <ToggleRow
                label="Log de recursos"
                hint="Registra CPU/RAM periódicamente en los logs"
                checked={boolVal('log_resource_usage', true)}
                overridden={isOverridden('log_resource_usage')}
                onChange={(v) => setField('log_resource_usage', v)}
                last
              />
            </Box>

            {/* Una sola grilla: los campos visibles fluyen y se
                redistribuyen solos — sin filas con espacio muerto
                cuando un switch apaga su subgrupo. */}
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} spacing="md">
              {boolVal('enable_monitoring') && (
                <>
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
                </>
              )}

              {boolVal('enable_dynamic_workers') && (
                <>
                  <NumField
                    label="Workers mínimos"
                    value={numVal('min_workers')}
                    overridden={isOverridden('min_workers')}
                    onChange={(v) => setField('min_workers', v)}
                    min={1} max={1024}
                  />
                  <NumField
                    label="Workers máximos"
                    value={numVal('max_workers')}
                    overridden={isOverridden('max_workers')}
                    onChange={(v) => setField('max_workers', v)}
                    min={1} max={1024}
                  />
                  <NumField
                    label="Workers ideales"
                    value={numVal('ideal_workers')}
                    overridden={isOverridden('ideal_workers')}
                    onChange={(v) => setField('ideal_workers', v)}
                    min={1} max={1024}
                  />
                  <NumField
                    label="Umbral consecutivo"
                    hint="Muestras seguidas antes de ajustar"
                    value={numVal('consecutive_threshold')}
                    overridden={isOverridden('consecutive_threshold')}
                    onChange={(v) => setField('consecutive_threshold', v)}
                    min={1} max={100}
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
                  <div>
                    {/* Tabs junto al título cuando hay espacio;
                        wrap las baja debajo en pantallas angostas. */}
                    <Group justify="space-between" wrap="wrap" gap={6} mb={4}>
                      <Group gap={6} wrap="nowrap">
                        <Text size="sm" fw={600}>Límite de RAM</Text>
                        {(isOverridden('max_memory_percent') || isOverridden('max_memory_mb')) && (
                          <Badge size="xs" variant="light" color="brand">personalizado</Badge>
                        )}
                      </Group>
                      <SegmentedControl
                        size="xs"
                        value={ramMode}
                        onChange={(v) => setRamMode(v as 'percent' | 'mb')}
                        data={[
                          { label: 'Porcentaje %', value: 'percent' },
                          { label: 'Megabytes', value: 'mb' },
                        ]}
                      />
                    </Group>
                    {ramMode === 'percent' ? (
                      <NumberInput
                        size="sm"
                        value={numVal('max_memory_percent') ?? ''}
                        onChange={(v) => setField('max_memory_percent', v === '' ? null : Number(v))}
                        min={1} max={100} step={0.5}
                        hideControls
                      />
                    ) : (
                      <NumberInput
                        size="sm"
                        value={numVal('max_memory_mb') ?? ''}
                        onChange={(v) => setField('max_memory_mb', v === '' ? null : Number(v))}
                        min={1}
                        hideControls
                      />
                    )}
                    <Text size="xs" c="dimmed" mt={2}>
                      El backend usa el umbral activo para ajustar y frenar workers
                    </Text>
                  </div>
                </>
              )}

              {boolVal('throttle_on_limit') && (
                <>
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
                </>
              )}

              {boolVal('log_resource_usage') && (
                <NumField
                  label="Intervalo de log (s)"
                  value={numVal('log_interval')}
                  overridden={isOverridden('log_interval')}
                  onChange={(v) => setField('log_interval', v)}
                  min={1} max={86400}
                />
              )}
            </SimpleGrid>
          </div>
        </Stack>
      )}
    </Card>
  );
};

export default WorkerConfigForm;
