import { useMemo, useState } from 'react';
import { Clock, TriangleAlert } from 'lucide-react';
import { Badge, Group, NumberInput, Paper, Select, SimpleGrid, Stack, Text } from '@mantine/core';
import type { OperationalParams as OperationalParamsData } from '../../services/types/optimization.types';
import { BoolField, FieldGrid, NumField, SectionCard } from '../../components/ui/ParamField';
import { computeFranjas, formatHour } from '../../utils/slots';

interface OperationalParamsProps {
  params: OperationalParamsData;
  onChange: (params: OperationalParamsData) => void;
  disabled: boolean;
  /** 'individual' | 'map' — define cómo se cuentan las rutas del preview. */
  mode?: string;
}

/** Duraciones de franja horaria ofrecidas como presets (minutos). */
const DURATION_PRESETS = [
  { value: 30, label: '30 minutos' },
  { value: 60, label: '1 hora' },
  { value: 90, label: '1 hora y media' },
  { value: 120, label: '2 horas' },
  { value: 180, label: '3 horas' },
  { value: 240, label: '4 horas' },
  { value: 360, label: '6 horas' },
  { value: 720, label: '12 horas' },
  { value: 1440, label: '24 horas' },
];

const CUSTOM_DURATION = '__custom__';
/** Máximo de chips de franja renderizados (el resto se resume en "+N"). */
const MAX_CHIPS = 24;

const OperationalParams = ({ params, onChange, disabled, mode = 'individual' }: OperationalParamsProps) => {
  const handleChange = (field: keyof OperationalParamsData, value: number | boolean) => {
    onChange({ ...params, [field]: value });
  };

  const isCustomDuration = !DURATION_PRESETS.some((p) => p.value === params.time_slot_interval);
  // "Personalizado…" es una elección de UI: solo fuerza el input custom;
  // si el valor vuelve a ser preset (edición externa) el select se sincroniza.
  const [customRequested, setCustomRequested] = useState(false);
  const showCustomDuration = customRequested || isCustomDuration;

  const franjas = useMemo(
    () =>
      params.enable_time_slots
        ? computeFranjas(params.service_hours_start, params.service_hours_end, params.time_slot_interval)
        : computeFranjas(0, 24, 1440),
    [params.enable_time_slots, params.service_hours_start, params.service_hours_end, params.time_slot_interval],
  );

  const hasValidRange = params.service_hours_end > params.service_hours_start;
  const routesPerFranja = Math.max(1, params.num_routes_per_slot || 1);
  const totalRoutes = franjas.length * routesPerFranja;
  const isMap = mode === 'map';

  const handleDurationChange = (value: string | null) => {
    if (!value) return;
    if (value === CUSTOM_DURATION) {
      setCustomRequested(true);
      return;
    }
    setCustomRequested(false);
    handleChange('time_slot_interval', Number(value));
  };

  return (
    <SectionCard
      title="Parámetros Operativos"
      description="Horario del servicio y cómo se divide el día en franjas de análisis"
      icon={<Clock size={18} />}
    >
      <Stack gap="md">
        {/* Fila 1: switch y rutas a mitades. Fila 2 (solo con franjas):
            horas + duración en 3 columnas. */}
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <BoolField
            label="Analizar por franjas horarias"
            tooltip="Divide el horario del servicio en franjas (ej. cada 2 horas) y optimiza rutas independientes por franja. Actívalo si la demanda cambia entre la mañana y la tarde."
            checked={params.enable_time_slots}
            onChange={(v) => handleChange('enable_time_slots', v)}
            disabled={disabled}
          />
          {/* Siempre visible: sin franjas el día es una sola franja completa
              y el backend genera N rutas dentro de ella (config_applier
              activa time slots si num_routes_per_slot > 1). */}
          <NumField
            label={isMap ? 'Rutas por mapa' : 'Rutas por franja'}
            tooltip={
              isMap
                ? 'Cuántas rutas conforman cada mapa de transporte por franja.'
                : params.enable_time_slots
                  ? 'Cuántas rutas independientes se generan dentro de cada franja horaria.'
                  : 'Sin franjas el día se analiza como una sola franja completa: este valor define cuántas rutas se generan en ella.'
            }
            value={params.num_routes_per_slot}
            onChange={(v) => handleChange('num_routes_per_slot', v)}
            disabled={disabled}
            min={1}
          />
        </SimpleGrid>

        {params.enable_time_slots && (
          <FieldGrid>
            <NumField
              label="Hora inicio servicio"
              tooltip="Hora (0-24, formato 24h) en la que inicia el servicio de transporte."
              value={params.service_hours_start}
              onChange={(v) => handleChange('service_hours_start', v)}
              disabled={disabled}
              min={0}
              max={24}
            />
            <NumField
              label="Hora fin servicio"
              tooltip="Hora (0-24, formato 24h) en la que termina el servicio de transporte."
              value={params.service_hours_end}
              onChange={(v) => handleChange('service_hours_end', v)}
              disabled={disabled}
              min={0}
              max={24}
            />
            <div>
              <Select
                label={
                  <Text size="xs" fw={600} tt="uppercase" style={{ letterSpacing: '0.05em' }}>
                    Duración de cada franja
                  </Text>
                }
                data={[
                  ...DURATION_PRESETS.map((p) => ({ value: String(p.value), label: p.label })),
                  { value: CUSTOM_DURATION, label: 'Personalizado…' },
                ]}
                value={showCustomDuration ? CUSTOM_DURATION : String(params.time_slot_interval)}
                onChange={handleDurationChange}
                disabled={disabled}
                allowDeselect={false}
              />
              {showCustomDuration && (
                <NumberInput
                  mt={6}
                  size="sm"
                  value={params.time_slot_interval}
                  onChange={(v) => handleChange('time_slot_interval', typeof v === 'number' ? v : Number(v) || 60)}
                  disabled={disabled}
                  min={5}
                  max={1440}
                  step={15}
                  suffix=" min"
                />
              )}
            </div>
          </FieldGrid>
        )}

        {params.enable_time_slots ? (
          <Paper withBorder radius="md" p="sm" bg="var(--mantine-color-body)">
              <Stack gap={6}>
                <Group gap="xs">
                  <Text size="xs" fw={700} tt="uppercase" c="dimmed" style={{ letterSpacing: '0.06em' }}>
                    Vista previa de franjas
                  </Text>
                  <Badge size="sm" variant="light" color="brand" radius="sm">
                    {franjas.length} {franjas.length === 1 ? 'franja' : 'franjas'}
                  </Badge>
                </Group>
                {hasValidRange ? (
                  <>
                    <Group gap={6} wrap="wrap">
                      {franjas.slice(0, MAX_CHIPS).map((f, i) => (
                        <Badge
                          key={i}
                          variant="outline"
                          color="gray"
                          radius="sm"
                          ff="monospace"
                          style={{ fontWeight: 500 }}
                        >
                          {formatHour(f.start)}–{formatHour(f.end)}
                        </Badge>
                      ))}
                      {franjas.length > MAX_CHIPS && (
                        <Text size="xs" c="dimmed">+{franjas.length - MAX_CHIPS} más</Text>
                      )}
                    </Group>
                    <Text size="xs" c="dimmed">
                      {isMap
                        ? `${franjas.length} ${franjas.length === 1 ? 'mapa' : 'mapas'} (uno por franja), cada uno con ${routesPerFranja} ${routesPerFranja === 1 ? 'ruta' : 'rutas'}.`
                        : `${franjas.length} ${franjas.length === 1 ? 'franja' : 'franjas'} × ${routesPerFranja} ${routesPerFranja === 1 ? 'ruta' : 'rutas'} = ${totalRoutes} rutas en total.`}
                    </Text>
                  </>
                ) : (
                  <Group gap={6} wrap="nowrap">
                    <TriangleAlert size={14} style={{ color: 'var(--mantine-color-yellow-6)', flexShrink: 0 }} />
                    <Text size="xs" c="dimmed">
                      La hora de fin debe ser mayor que la de inicio para calcular las franjas.
                    </Text>
                  </Group>
                )}
              </Stack>
            </Paper>
        ) : (
          // Sin franjas el campo ya está visible junto al switch; el backend
          // convierte el día en una sola franja completa (config_applier
          // activa time slots si num_routes_per_slot > 1).
          <Text size="xs" c="dimmed">
            {routesPerFranja > 1
              ? `Sin franjas: se ejecutará una sola franja de 24 h con ${routesPerFranja} ${routesPerFranja === 1 ? 'ruta' : 'rutas'}.`
              : 'Sin franjas: se generará una sola ruta optimizada para todo el horario del servicio.'}
          </Text>
        )}
      </Stack>
    </SectionCard>
  );
};

export default OperationalParams;
