import { useState } from 'react';
import { Alert, Button, Group, SimpleGrid, Stack, Tabs, Text } from '@mantine/core';
import { Info, Scale, SlidersHorizontal } from 'lucide-react';
import type { AlgorithmMode, FitnessWeights } from '../../services/types/optimization.types';
import { SectionCard, SliderField } from '../../components/ui/ParamField';
import CompactMultiSelect from '../../components/ui/CompactMultiSelect';
import AhpMatrixInput from './AhpMatrixInput';
import { OBJECTIVE_OPTIONS, CORE_OBJECTIVE_NAMES } from '../../config/objectives';

interface WeightsSectionProps {
  weights: FitnessWeights;
  onChange: (weights: FitnessWeights) => void;
  disabled: boolean;
  algorithmMode?: AlgorithmMode;
  /** 'individual' | 'map' — ajusta el lenguaje de las notas. */
  chromosomeMode?: string;
  /** Objetivos NSGA seleccionados (para el AHP del ranking TOPSIS). */
  objectives?: string[] | null;
  /** Pesos TOPSIS por objetivo (V = w·r del frente de Pareto). */
  objectiveWeights?: Record<string, number> | null;
  onObjectiveWeightsChange?: (weights: Record<string, number> | null) => void;
}

const WEIGHT_FIELDS: { key: keyof FitnessWeights; label: string; tooltip: string }[] = [
  { key: 'efficiency', label: 'Eficiencia', tooltip: 'Mide qué tan eficientemente se utiliza la flota de buses para satisfacer la demanda. Valores altos priorizan rutas con alta ocupación.' },
  { key: 'coverage', label: 'Cobertura', tooltip: 'Porcentaje de demanda total que es atendida por el sistema de transporte. Valores altos priorizan máxima cobertura.' },
  { key: 'equity', label: 'Equidad', tooltip: 'Mide qué tan equitativamente se distribuye el servicio entre diferentes estratos socioeconómicos. Valores altos priorizan equidad.' },
  { key: 'economy', label: 'Economía', tooltip: 'Mide el costo operativo del sistema de transporte. Valores altos priorizan minimizar costos operativos.' },
  { key: 'speed', label: 'Velocidad', tooltip: 'Mide la velocidad promedio de los buses en las rutas. Valores altos priorizan rutas más rápidas.' },
  { key: 'transfers', label: 'Transferencias', tooltip: 'Mide el número de transferencias necesarias para completar un viaje. Valores altos penalizan rutas con muchas transferencias.' },
  { key: 'speed_max', label: 'Velocidad máxima', tooltip: 'Prioriza rutas que aprovechan vías con alta velocidad máxima. Valores altos fomentan uso de vías rápidas.' },
  { key: 'route_directness', label: 'Rectitud de ruta', tooltip: 'Prioriza rutas más directas con menos desvíos. Valores altos reducen la distancia recorrida innecesaria.' },
  { key: 'travel_time_real', label: 'Tiempo viaje real', tooltip: 'Mide el tiempo real de viaje considerando congestión y condiciones reales. Valores altos priorizan viajes más cortos.' },
  { key: 'operating_cost', label: 'Costo operativo', tooltip: 'Costo total de operación del sistema incluyendo combustible, mantenimiento y personal. Valores altos minimizan costos.' },
  { key: 'accessibility', label: 'Accesibilidad', tooltip: 'Mide qué tan fácil es acceder al sistema de transporte desde diferentes puntos. Valores altos mejoran accesibilidad.' },
  { key: 'population_density', label: 'Densidad poblacional', tooltip: 'Prioriza rutas en zonas de mayor densidad de población. Valores altos concentran el servicio donde más demanda potencial existe.' },
  { key: 'redundancy', label: 'Redundancia', tooltip: 'Mide la duplicación de cobertura entre rutas. Valores altos penalizan rutas redundantes; valores bajos permiten solapamiento como respaldo.' },
  { key: 'emissions_estimate', label: 'Emisiones estimadas', tooltip: 'Estima las emisiones contaminantes del sistema. Valores altos priorizan rutas con menor huella ambiental.' },
];

/**
 * Sección única de prioridades: pesos directos (sliders) o asistente AHP
 * (comparación pareada). Ambos escriben el mismo `fitness_weights` — AHP
 * es solo otra forma de calcularlos.
 *
 * En modo NSGA la selección es por dominancia de Pareto (no por pesos
 * escalares) y el ranking TOPSIS es no ponderado: los pesos no intervienen,
 * así que se muestra una nota en lugar del editor.
 */
const WeightsSection = ({ weights, onChange, disabled, algorithmMode = 'weighted', chromosomeMode, objectives, objectiveWeights, onObjectiveWeightsChange }: WeightsSectionProps) => {
  const isNsga = algorithmMode === 'nsga2' || algorithmMode === 'nsga3';
  const isMap = chromosomeMode === 'map';
  const [ahpObjectives, setAhpObjectives] = useState<string[]>(CORE_OBJECTIVE_NAMES);
  // En NSGA el AHP pondera los OBJETIVOS del frente (TOPSIS V=w·r), no los
  // fitness_weights escalares. Se comparan solo los criterios seleccionados
  // en «Criterios a equilibrar» (o los 7 core si la lista está vacía).
  const nsgaAhpObjectives = objectives && objectives.length > 0 ? objectives : CORE_OBJECTIVE_NAMES;

  const handleSliderChange = (field: keyof FitnessWeights, value: number) => {
    onChange({ ...weights, [field]: value });
  };

  const applyAhpWeights = (ahpWeights: Partial<Record<string, number>>) => {
    const merged = { ...weights } as unknown as Record<string, number>;
    for (const [name, w] of Object.entries(ahpWeights)) {
      if (typeof w === 'number' && name in weights) merged[name] = w;
    }
    onChange(merged as unknown as FitnessWeights);
  };

  const applyObjectiveWeights = (ahpWeights: Partial<Record<string, number>>) => {
    const allowed = new Set(nsgaAhpObjectives);
    const merged: Record<string, number> = {};
    for (const [name, w] of Object.entries(ahpWeights)) {
      if (typeof w === 'number' && allowed.has(name)) merged[name] = w;
    }
    onObjectiveWeightsChange?.(Object.keys(merged).length ? merged : null);
  };

  const total = Object.values(weights).reduce((sum, val) => sum + (val ?? 0), 0);
  const hasPositiveWeight = total > 0;

  if (isNsga) {
    return (
      <SectionCard
        title="Pesos de importancia"
        description="Qué criterios pesan más al elegir la opción final del frente de Pareto"
        icon={<Scale size={18} />}
      >
        <Stack gap="md">
          <Alert color="gray" variant="light" icon={<Info size={16} />}>
            En modo <b>{algorithmMode === 'nsga2' ? 'NSGA-II' : 'NSGA-III'}</b> el algoritmo compara
            las {isMap ? 'mapas' : 'rutas'} criterio por criterio (sin sumar pesos) y te devuelve
            un menú de opciones equilibradas. Aquí solo ponderas el <b>ranking final</b>{' '}
            (TOPSIS): qué criterios deben inclinar la balanza al elegir entre las opciones.
            Déjalo vacío para un ranking neutral.
          </Alert>
          {onObjectiveWeightsChange && (
            <>
              <AhpMatrixInput
                objectives={nsgaAhpObjectives}
                disabled={disabled}
                onWeightsApplied={applyObjectiveWeights}
              />
              {objectiveWeights && Object.keys(objectiveWeights).length > 0 && (
                <Group justify="flex-end">
                  <Button
                    size="compact-sm"
                    variant="subtle"
                    color="gray"
                    onClick={() => onObjectiveWeightsChange(null)}
                    disabled={disabled}
                  >
                    Quitar pesos del ranking
                  </Button>
                </Group>
              )}
            </>
          )}
        </Stack>
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="Pesos de importancia"
      description="Qué es más importante para ti: cobertura, equidad, costo… Define los pesos a mano o deja que el asistente AHP los calcule por comparación pareada"
      icon={<SlidersHorizontal size={18} />}
    >
      <Tabs defaultValue="sliders" variant="outline" radius="md">
        <Tabs.List>
          <Tabs.Tab value="sliders" leftSection={<SlidersHorizontal size={14} />}>
            Pesos directos
          </Tabs.Tab>
          <Tabs.Tab value="ahp" leftSection={<Scale size={14} />}>
            Asistente AHP
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="sliders" pt="md">
          <Stack gap="md">
            {!hasPositiveWeight && (
              <Alert color="yellow" variant="light">
                Al menos un criterio debe tener importancia mayor a cero.
              </Alert>
            )}
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3, xl: 4 }} spacing="lg">
              {WEIGHT_FIELDS.map(({ key, label, tooltip }) => {
                const value = weights[key] ?? 0;
                const share = total > 0 ? (value / total) * 100 : 0;
                return (
                  <SliderField
                    key={key}
                    label={label}
                    tooltip={tooltip}
                    value={value}
                    onChange={(v) => handleSliderChange(key, v)}
                    disabled={disabled}
                    displayValue={`${share.toFixed(0)}%`}
                  />
                );
              })}
            </SimpleGrid>
            <Text size="xs" c="dimmed">
              El valor mostrado es la participación efectiva de cada criterio tras la normalización.
              Ajusta los pesos según las prioridades del sistema — no es necesario que sumen 100%.
            </Text>
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="ahp" pt="md">
          <Stack gap="md">
            <CompactMultiSelect
              label={
                <Text size="xs" fw={600} tt="uppercase" style={{ letterSpacing: '0.05em' }}>
                  Criterios a ponderar
                </Text>
              }
              placeholder="Los 7 criterios principales"
              data={OBJECTIVE_OPTIONS}
              value={ahpObjectives}
              onChange={setAhpObjectives}
              disabled={disabled}
            />
            <Text size="xs" c="dimmed">
              Con más de 9 criterios la comparación se vuelve menos confiable (se avisa, no se bloquea).
            </Text>
            <AhpMatrixInput
              objectives={ahpObjectives}
              disabled={disabled}
              onWeightsApplied={applyAhpWeights}
            />
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </SectionCard>
  );
};

export default WeightsSection;
