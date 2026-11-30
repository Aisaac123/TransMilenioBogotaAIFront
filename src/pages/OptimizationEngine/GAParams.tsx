import { ActionIcon, Button, Group, NumberInput, Stack, Text } from '@mantine/core';
import { Dna, Plus, Trash2 } from 'lucide-react';
import type { GAParams as GAParamsData, DistanceBiasRange } from '../../services/types/optimization.types';
import InfoTooltip from '../../components/ui/InfoTooltip';
import { BoolField, FieldGrid, NumField, SectionCard, SelectField, SubsectionLabel } from '../../components/ui/ParamField';

interface GAParamsProps {
  params: GAParamsData;
  onChange: (params: GAParamsData) => void;
  disabled: boolean;
}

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
    const newDistanceBias = params.distance_bias_km.filter((_, i) => i !== index);
    onChange({ ...params, distance_bias_km: newDistanceBias });
  };

  return (
    <Stack gap="md">
      <Stack gap="md">
        <SubsectionLabel>Evolución del algoritmo</SubsectionLabel>
        <FieldGrid>
          <NumField label="Tamaño población" tooltip="Número de individuos en cada generación del algoritmo genético. Valores mayores aumentan la diversidad pero requieren más tiempo." value={params.population_size} onChange={(v) => handleChange('population_size', v)} disabled={disabled} />
          <NumField label="Generaciones" tooltip="Número de iteraciones del algoritmo genético. Más generaciones pueden mejorar la solución pero aumentan el tiempo de ejecución." value={params.generations} onChange={(v) => handleChange('generations', v)} disabled={disabled} />
          <NumField label="Tasa mutación" tooltip="Probabilidad de que un individuo sufra mutación aleatoria. Valores típicos: 0.01-0.2." value={params.mutation_rate} onChange={(v) => handleChange('mutation_rate', v)} disabled={disabled} step={0.01} decimalScale={2} />
          <NumField label="Tasa crossover" tooltip="Probabilidad de que dos padres se crucen para crear descendencia. Valores típicos: 0.7-0.9." value={params.crossover_rate} onChange={(v) => handleChange('crossover_rate', v)} disabled={disabled} step={0.01} decimalScale={2} />
          <NumField label="Elitismo" tooltip="Número de mejores individuos que se preservan sin cambios en la siguiente generación." value={params.elitism_count} onChange={(v) => handleChange('elitism_count', v)} disabled={disabled} />
          <NumField label="Tamaño torneo" tooltip="Número de individuos que compiten en el torneo de selección. Valores mayores aumentan la presión de selección." value={params.tournament_size} onChange={(v) => handleChange('tournament_size', v)} disabled={disabled} />
        </FieldGrid>

        <SubsectionLabel>Restricciones de rutas</SubsectionLabel>
        <FieldGrid>
          <NumField label="Longitud mínima ruta" tooltip="Número mínimo de paradas que debe tener una ruta generada." value={params.min_route_length} onChange={(v) => handleChange('min_route_length', v)} disabled={disabled} />
          <NumField label="Longitud máxima ruta" tooltip="Número máximo de paradas que puede tener una ruta generada." value={params.max_route_length} onChange={(v) => handleChange('max_route_length', v)} disabled={disabled} />
          <NumField label="Tiempo máximo viaje (min)" tooltip="Tiempo máximo permitido para un viaje completo. Rutas que excedan este tiempo serán penalizadas." value={params.max_travel_time_min} onChange={(v) => handleChange('max_travel_time_min', v)} disabled={disabled} step={0.1} decimalScale={1} />
          <NumField label="Capacidad bus" tooltip="Número máximo de pasajeros que puede transportar un bus simultáneamente." value={params.bus_capacity} onChange={(v) => handleChange('bus_capacity', v)} disabled={disabled} />
          <NumField label="Penalización conectividad" tooltip="Penalización aplicada a rutas que no están bien conectadas al resto del sistema." value={params.connectivity_penalty} onChange={(v) => handleChange('connectivity_penalty', v)} disabled={disabled} />
        </FieldGrid>

        <SubsectionLabel>Datos y seguimiento</SubsectionLabel>
        <FieldGrid>
          <NumField label="Intervalo checkpoint" tooltip="Número de generaciones entre cada punto de control para guardar el progreso." value={params.checkpoint_interval} onChange={(v) => handleChange('checkpoint_interval', v)} disabled={disabled} />
          <NumField label="Intervalo log" tooltip="Número de generaciones entre cada registro de progreso en los logs." value={params.log_interval} onChange={(v) => handleChange('log_interval', v)} disabled={disabled} />
          <NumField label="Ratio muestra demanda" tooltip="Proporción de datos de demanda a usar para el cálculo (0-1)." value={params.demand_sample_ratio} onChange={(v) => handleChange('demand_sample_ratio', v)} disabled={disabled} step={0.01} decimalScale={2} />
          <NumField label="Umbral filtro demanda" tooltip="Valor mínimo de demanda para incluir una parada en el cálculo." value={params.demand_filter_threshold} onChange={(v) => handleChange('demand_filter_threshold', v)} disabled={disabled} step={0.01} decimalScale={2} />
        </FieldGrid>

        <SubsectionLabel>Población inicial</SubsectionLabel>
        <FieldGrid>
          <SelectField
            label="Estrategia de seeding"
            tooltip="Cómo se generan los individuos de la población inicial. 'Híbrido' mezcla aleatoria + guiada por demanda + warm start."
            value={params.seeding_strategy ?? 'random'}
            onChange={(v) => handleChange('seeding_strategy', v)}
            options={[
              { value: 'random', label: 'Aleatoria' },
              { value: 'demand_guided', label: 'Guiada por demanda' },
              { value: 'warm_start', label: 'Warm start' },
              { value: 'hybrid', label: 'Híbrida' },
            ]}
            disabled={disabled}
          />
        </FieldGrid>
      </Stack>

      <div>
        <Group gap={4} mb="xs">
          <Text size="sm" fw={500}>Sesgo distancia (km)</Text>
          <InfoTooltip content="Rangos de distancia con pesos para preferir rutas de cierta longitud. Mayor peso = mayor preferencia para ese rango de distancia." />
        </Group>
        <Stack gap="xs">
          {params.distance_bias_km.map((range, index) => (
            <Group key={index} gap="sm" wrap="nowrap" align="flex-end">
              <NumberInput label="Min" style={{ flex: 1 }} value={range.min} onChange={(v) => handleDistanceBiasChange(index, 'min', typeof v === 'number' ? v : Number(v) || 0)} disabled={disabled} step={0.1} decimalScale={1} allowDecimal />
              <NumberInput label="Max" style={{ flex: 1 }} value={range.max} onChange={(v) => handleDistanceBiasChange(index, 'max', typeof v === 'number' ? v : Number(v) || 0)} disabled={disabled} step={0.1} decimalScale={1} allowDecimal />
              <NumberInput label="Peso" style={{ flex: 1 }} value={range.weight} onChange={(v) => handleDistanceBiasChange(index, 'weight', typeof v === 'number' ? v : Number(v) || 0)} disabled={disabled} step={0.1} decimalScale={1} allowDecimal />
              <ActionIcon variant="subtle" color="red" onClick={() => removeDistanceBiasRange(index)} disabled={disabled} mb={4} aria-label="Eliminar rango">
                <Trash2 size={16} />
              </ActionIcon>
            </Group>
          ))}
          <div>
            <Button size="compact-sm" variant="light" leftSection={<Plus size={14} />} onClick={addDistanceBiasRange} disabled={disabled}>
              Agregar Rango
            </Button>
          </div>
        </Stack>
      </div>

      <SubsectionLabel>Opciones avanzadas</SubsectionLabel>
      <FieldGrid>
        <BoolField label="Vectorización NumPy" tooltip="Usa operaciones vectorizadas de NumPy para acelerar cálculos. Significativamente más rápido para grandes conjuntos de datos." checked={params.enable_numpy_vectorization} onChange={(v) => handleChange('enable_numpy_vectorization', v)} disabled={disabled} />
        <BoolField label="Índice espacial" tooltip="Usa índices espaciales para acelerar búsquedas geográficas. Útil para grandes redes de transporte." checked={params.enable_spatial_index} onChange={(v) => handleChange('enable_spatial_index', v)} disabled={disabled} />
        <BoolField label="Timer rendimiento" tooltip="Mide el tiempo de ejecución de cada componente del algoritmo. Útil para identificar cuellos de botella." checked={params.enable_performance_timer} onChange={(v) => handleChange('enable_performance_timer', v)} disabled={disabled} />
        <BoolField label="Validación conectividad" tooltip="Verifica que las rutas generadas estén conectadas correctamente. Rechaza rutas inválidas antes de evaluar su fitness." checked={params.enable_connectivity_validation} onChange={(v) => handleChange('enable_connectivity_validation', v)} disabled={disabled} />
      </FieldGrid>
    </Stack>
  );
};

const GAParams = (props: GAParamsProps) => (
  <SectionCard
    title="Parámetros del Algoritmo Genético"
    description="Tamaño y evolución de la población. Pruebas rápidas: 10×10 · Producción: 50×50 o más (más lento pero mejor solución)"
    icon={<Dna size={18} />}
  >
    <GAParamsEditor {...props} />
  </SectionCard>
);

export default GAParams;
