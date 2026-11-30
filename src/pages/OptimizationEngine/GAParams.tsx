import { useMemo } from 'react';
import { Accordion, ActionIcon, Button, Card, Group, NumberInput, Stack, Text } from '@mantine/core';
import { Dna, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import type { GAParams as GAParamsData, DistanceBiasRange } from '../../services/types/optimization.types';
import InfoTooltip from '../../components/ui/InfoTooltip';
import { BoolField, FieldGrid, IntSliderField, NumField, SectionCard, SelectField, SubsectionLabel } from '../../components/ui/ParamField';

interface GAParamsProps {
  params: GAParamsData;
  onChange: (params: GAParamsData) => void;
  disabled: boolean;
}

/** Presets de esfuerzo: solo tocan población y generaciones. */
const EFFORT_PRESETS = [
  { key: 'quick', label: 'Prueba rápida', population: 10, generations: 10, hint: 'Minutos — para validar configuración' },
  { key: 'balanced', label: 'Equilibrada', population: 30, generations: 30, hint: 'Balance tiempo/calidad' },
  { key: 'production', label: 'Producción', population: 60, generations: 100, hint: 'Máxima calidad — horas' },
] as const;

const pct = (v: number) => `${(v * 100).toFixed(0)}%`;

const GAParamsEditor = ({ params, onChange, disabled }: GAParamsProps) => {
  const handleChange = (field: keyof GAParamsData, value: number | boolean | string) => {
    onChange({ ...params, [field]: value });
  };

  const handleDistanceBiasChange = (index: number, field: keyof DistanceBiasRange, value: number) => {
    const newDistanceBias = [...params.distance_bias_km];
    newDistanceBias[index] = { ...newDistanceBias[index], [field]: value };
    onChange({ ...params, distance_bias_km: newDistanceBias });
  };

  const addDistanceBiasRange = () => {
    const newRange: DistanceBiasRange = { min: 0, max: 10, weight: 1.0 };
    onChange({ ...params, distance_bias_km: [...params.distance_bias_km, newRange] });
  };

  const removeDistanceBiasRange = (index: number) => {
    onChange({ ...params, distance_bias_km: params.distance_bias_km.filter((_, i) => i !== index) });
  };

  const activePreset = useMemo(
    () => EFFORT_PRESETS.find(
      (p) => p.population === params.population_size && p.generations === params.generations,
    )?.key ?? null,
    [params.population_size, params.generations],
  );

  const applyPreset = (key: (typeof EFFORT_PRESETS)[number]['key']) => {
    const preset = EFFORT_PRESETS.find((p) => p.key === key);
    if (preset) {
      onChange({ ...params, population_size: preset.population, generations: preset.generations });
    }
  };

  return (
    <Stack gap="lg">
      {/* Esfuerzo: preset + sliders de los 4 parámetros que más se tocan */}
      <Stack gap="md">
        <SubsectionLabel>Esfuerzo de búsqueda</SubsectionLabel>
        <Group gap="xs" wrap="wrap">
          {EFFORT_PRESETS.map((preset) => (
            <Button
              key={preset.key}
              size="compact-sm"
              variant={activePreset === preset.key ? 'filled' : 'light'}
              color={activePreset === preset.key ? 'brand' : 'gray'}
              onClick={() => applyPreset(preset.key)}
              disabled={disabled}
              title={preset.hint}
            >
              {preset.label}
            </Button>
          ))}
          {activePreset === null && (
            <Text size="xs" c="dimmed">Valores personalizados</Text>
          )}
        </Group>

        <Card withBorder radius="md" padding="md">
          <Stack gap="md">
            <Group justify="space-between" wrap="nowrap">
              <Text size="sm" fw={600}>Parámetros principales</Text>
              <Group gap={4}>
                <Text size="xs" c="dimmed">El tiempo crece con franjas × rutas × población × generaciones</Text>
                <InfoTooltip content="Cada franja y cada ruta corre su propia evolución. Duplicar la población o las generaciones duplica (aprox.) el tiempo total." />
              </Group>
            </Group>
            <IntSliderField
              label="Tamaño de población"
              tooltip="Cuántas rutas candidatas explora el algoritmo en cada generación. Más población = más diversidad, más lento."
              value={params.population_size}
              onChange={(v) => handleChange('population_size', v)}
              min={5} max={200} step={5}
              disabled={disabled}
            />
            <IntSliderField
              label="Generaciones"
              tooltip="Cuántas rondas de mejora ejecuta el algoritmo. Más generaciones = más refinamiento, más lento."
              value={params.generations}
              onChange={(v) => handleChange('generations', v)}
              min={5} max={300} step={5}
              disabled={disabled}
            />
            <IntSliderField
              label="Tasa de mutación"
              tooltip="Probabilidad de que una ruta candidata sufra un cambio aleatorio. Típico: 1–20%."
              value={params.mutation_rate}
              onChange={(v) => handleChange('mutation_rate', v)}
              min={0} max={0.5} step={0.01}
              format={pct}
              disabled={disabled}
            />
            <IntSliderField
              label="Tasa de cruce"
              tooltip="Probabilidad de que dos rutas se combinen para crear descendencia. Típico: 70–90%."
              value={params.crossover_rate}
              onChange={(v) => handleChange('crossover_rate', v)}
              min={0} max={1} step={0.05}
              format={pct}
              disabled={disabled}
            />
            <FieldGrid>
              <NumField label="Elitismo" tooltip="Cuántas de las mejores rutas se conservan intactas en la siguiente generación." value={params.elitism_count} onChange={(v) => handleChange('elitism_count', v)} disabled={disabled} min={0} />
              <NumField label="Tamaño de torneo" tooltip="Cuántas candidatas compiten al elegir padres. Más grande = más presión hacia las buenas, menos variedad." value={params.tournament_size} onChange={(v) => handleChange('tournament_size', v)} disabled={disabled} min={2} />
            </FieldGrid>
          </Stack>
        </Card>
      </Stack>

      {/* Ajustes finos: colapsados por defecto para no abrumar */}
      <Accordion variant="separated" radius="md">
        <Accordion.Item value="advanced">
          <Accordion.Control>
            <Group gap="xs">
              <SlidersHorizontal size={15} />
              <Text size="sm" fw={600}>Ajustes avanzados</Text>
              <Text size="xs" c="dimmed">Restricciones de ruta, datos, población inicial y rendimiento</Text>
            </Group>
          </Accordion.Control>
          <Accordion.Panel>
            <Stack gap="lg" pt="sm">
              <div>
                <SubsectionLabel>Restricciones de rutas</SubsectionLabel>
                <FieldGrid>
                  <NumField label="Paradas mín. por ruta" tooltip="Número mínimo de paradas que debe tener una ruta generada." value={params.min_route_length} onChange={(v) => handleChange('min_route_length', v)} disabled={disabled} />
                  <NumField label="Paradas máx. por ruta" tooltip="Número máximo de paradas que puede tener una ruta generada." value={params.max_route_length} onChange={(v) => handleChange('max_route_length', v)} disabled={disabled} />
                  <NumField label="Tiempo máx. de viaje (min)" tooltip="Tiempo máximo permitido para un viaje completo. Rutas que lo excedan son penalizadas." value={params.max_travel_time_min} onChange={(v) => handleChange('max_travel_time_min', v)} disabled={disabled} step={0.1} decimalScale={1} />
                  <NumField label="Capacidad del bus" tooltip="Número máximo de pasajeros que puede transportar un bus simultáneamente." value={params.bus_capacity} onChange={(v) => handleChange('bus_capacity', v)} disabled={disabled} />
                  <NumField label="Penalización conectividad" tooltip="Penalización aplicada a rutas mal conectadas con el resto del sistema." value={params.connectivity_penalty} onChange={(v) => handleChange('connectivity_penalty', v)} disabled={disabled} />
                </FieldGrid>
              </div>

              <div>
                <SubsectionLabel>Datos y seguimiento</SubsectionLabel>
                <FieldGrid>
                  <NumField label="Cada cuántas generaciones guardar checkpoint" tooltip="Punto de guardado del progreso; permite reanudar si la ejecución se interrumpe." value={params.checkpoint_interval} onChange={(v) => handleChange('checkpoint_interval', v)} disabled={disabled} />
                  <NumField label="Cada cuántas generaciones registrar log" tooltip="Frecuencia de líneas de progreso en los logs de la ejecución." value={params.log_interval} onChange={(v) => handleChange('log_interval', v)} disabled={disabled} />
                  <NumField label="Proporción de datos de demanda" tooltip="Qué fracción de los datos de demanda usar (1.0 = todos; menor = más rápido pero menos preciso)." value={params.demand_sample_ratio} onChange={(v) => handleChange('demand_sample_ratio', v)} disabled={disabled} step={0.01} decimalScale={2} />
                  <NumField label="Umbral mínimo de demanda" tooltip="Paradas con demanda menor a este valor se excluyen del cálculo." value={params.demand_filter_threshold} onChange={(v) => handleChange('demand_filter_threshold', v)} disabled={disabled} step={0.01} decimalScale={2} />
                </FieldGrid>
              </div>

              <div>
                <SubsectionLabel>Población inicial</SubsectionLabel>
                <FieldGrid>
                  <SelectField
                    label="Estrategia de arranque"
                    tooltip="Cómo se generan las rutas candidatas iniciales: aleatoria, guiada por la demanda real, desde rutas existentes (warm start) o una mezcla."
                    value={params.seeding_strategy ?? 'random'}
                    onChange={(v) => handleChange('seeding_strategy', v)}
                    options={[
                      { value: 'random', label: 'Aleatoria' },
                      { value: 'demand_guided', label: 'Guiada por demanda' },
                      { value: 'warm_start', label: 'Desde rutas existentes' },
                      { value: 'hybrid', label: 'Mixta (recomendada)' },
                    ]}
                    disabled={disabled}
                  />
                </FieldGrid>
              </div>

              <div>
                <Group gap={4} mb="xs">
                  <Text size="sm" fw={500}>Preferencia por distancia de ruta (km)</Text>
                  <InfoTooltip content="Rangos de distancia con un peso cada uno: el algoritmo favorece rutas cuya longitud caiga en los rangos con mayor peso. Usa varios rangos para premiar longitudes distintas." />
                </Group>
                <Stack gap="xs">
                  {params.distance_bias_km.map((range, index) => (
                    <Group key={index} gap="sm" wrap="nowrap" align="flex-end">
                      <NumberInput label="De (km)" style={{ flex: 1 }} value={range.min} onChange={(v) => handleDistanceBiasChange(index, 'min', typeof v === 'number' ? v : Number(v) || 0)} disabled={disabled} step={0.1} decimalScale={1} allowDecimal />
                      <NumberInput label="A (km)" style={{ flex: 1 }} value={range.max} onChange={(v) => handleDistanceBiasChange(index, 'max', typeof v === 'number' ? v : Number(v) || 0)} disabled={disabled} step={0.1} decimalScale={1} allowDecimal />
                      <NumberInput label="Peso" style={{ flex: 1 }} value={range.weight} onChange={(v) => handleDistanceBiasChange(index, 'weight', typeof v === 'number' ? v : Number(v) || 0)} disabled={disabled} step={0.1} decimalScale={1} allowDecimal />
                      <ActionIcon variant="subtle" color="red" onClick={() => removeDistanceBiasRange(index)} disabled={disabled} mb={4} aria-label="Eliminar rango">
                        <Trash2 size={16} />
                      </ActionIcon>
                    </Group>
                  ))}
                  <div>
                    <Button size="compact-sm" variant="light" leftSection={<Plus size={14} />} onClick={addDistanceBiasRange} disabled={disabled}>
                      Agregar rango
                    </Button>
                  </div>
                </Stack>
              </div>

              <div>
                <SubsectionLabel>Rendimiento</SubsectionLabel>
                <FieldGrid>
                  <BoolField label="Cálculos vectorizados (NumPy)" tooltip="Acelera los cálculos con operaciones vectorizadas. Déjalo activado salvo para depurar." checked={params.enable_numpy_vectorization} onChange={(v) => handleChange('enable_numpy_vectorization', v)} disabled={disabled} />
                  <BoolField label="Índice espacial" tooltip="Acelera las búsquedas geográficas en redes grandes. Actívalo si el mapa es extenso." checked={params.enable_spatial_index} onChange={(v) => handleChange('enable_spatial_index', v)} disabled={disabled} />
                  <BoolField label="Medir tiempos por componente" tooltip="Registra cuánto tarda cada parte del algoritmo. Útil para encontrar cuellos de botella." checked={params.enable_performance_timer} onChange={(v) => handleChange('enable_performance_timer', v)} disabled={disabled} />
                  <BoolField label="Validar conectividad de rutas" tooltip="Descarta rutas inválidas antes de evaluarlas. Recomendado activado." checked={params.enable_connectivity_validation} onChange={(v) => handleChange('enable_connectivity_validation', v)} disabled={disabled} />
                </FieldGrid>
              </div>
            </Stack>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </Stack>
  );
};

const GAParams = (props: GAParamsProps) => (
  <SectionCard
    title="Parámetros del Algoritmo Genético"
    description="Qué tan a fondo busca el algoritmo la mejor ruta. Los presets ajustan población y generaciones; el resto son refinamientos."
    icon={<Dna size={18} />}
  >
    <GAParamsEditor {...props} />
  </SectionCard>
);

export default GAParams;
