import { Alert, SimpleGrid, Stack, Text } from '@mantine/core';
import { Scale } from 'lucide-react';
import type { FitnessWeights } from '../../services/types/optimization.types';
import { SectionCard, SliderField } from '../../components/ui/ParamField';

interface FitnessSlidersProps {
  weights: FitnessWeights;
  onChange: (weights: FitnessWeights) => void;
  disabled: boolean;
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

const FitnessSliders = ({ weights, onChange, disabled }: FitnessSlidersProps) => {
  const handleChange = (field: keyof FitnessWeights, value: number) => {
    onChange({ ...weights, [field]: value });
  };

  const total = Object.values(weights).reduce((sum, val) => sum + (val ?? 0), 0);
  const hasPositiveWeight = total > 0;

  return (
    <SectionCard
      title="Pesos de Fitness"
      description="Qué es más importante para ti: cobertura, equidad, costo… Modo ponderado usa esto directo; NSGA lo usa solo para rankear el frente"
      icon={<Scale size={18} />}
    >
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
                onChange={(v) => handleChange(key, v)}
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
    </SectionCard>
  );
};

export default FitnessSliders;
