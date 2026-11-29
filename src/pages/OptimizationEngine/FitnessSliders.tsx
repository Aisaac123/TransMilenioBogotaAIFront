import { Alert, Stack } from '@mantine/core';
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
  { key: 'road_capacity', label: 'Capacidad vial', tooltip: 'Mide la capacidad de las vías utilizadas por las rutas. Valores altos priorizan vías con mayor capacidad.' },
  { key: 'road_class', label: 'Clase de vía', tooltip: 'Prioriza el uso de vías de mejor clasificación (ej. troncales, autopistas). Valores altos favorecen infraestructura vial principal.' },
  { key: 'travel_time_real', label: 'Tiempo viaje real', tooltip: 'Mide el tiempo real de viaje considerando congestión y condiciones reales. Valores altos priorizan viajes más cortos.' },
  { key: 'operating_cost', label: 'Costo operativo', tooltip: 'Costo total de operación del sistema incluyendo combustible, mantenimiento y personal. Valores altos minimizan costos.' },
  { key: 'frequency', label: 'Frecuencia', tooltip: 'Prioriza mayor frecuencia de paso de buses en las rutas. Valores altos mejoran la disponibilidad del servicio.' },
  { key: 'accessibility', label: 'Accesibilidad', tooltip: 'Mide qué tan fácil es acceder al sistema de transporte desde diferentes puntos. Valores altos mejoran accesibilidad.' },
  { key: 'bus_type_compatibility', label: 'Compatibilidad tipo bus', tooltip: 'Mide qué tan bien se ajustan los tipos de bus a las características de cada ruta. Valores altos priorizan asignaciones óptimas de flota.' },
  { key: 'population_density', label: 'Densidad poblacional', tooltip: 'Prioriza rutas en zonas de mayor densidad de población. Valores altos concentran el servicio donde más demanda potencial existe.' },
  { key: 'redundancy', label: 'Redundancia', tooltip: 'Mide la duplicación de cobertura entre rutas. Valores altos penalizan rutas redundantes; valores bajos permiten solapamiento como respaldo.' },
];

const FitnessSliders = ({ weights, onChange, disabled }: FitnessSlidersProps) => {
  const handleChange = (field: keyof FitnessWeights, value: number) => {
    onChange({ ...weights, [field]: value });
  };

  const total = Object.values(weights).reduce((sum, val) => sum + (val ?? 0), 0);
  const isValid = Math.abs(total - 1.0) < 0.01;

  return (
    <SectionCard title="Pesos de Fitness (deben sumar 100%)">
      <Stack gap="md">
        {WEIGHT_FIELDS.map(({ key, label, tooltip }) => (
          <SliderField
            key={key}
            label={label}
            tooltip={tooltip}
            value={weights[key] ?? 0}
            onChange={(v) => handleChange(key, v)}
            disabled={disabled}
          />
        ))}
        <Alert color={isValid ? 'green' : 'red'} variant="light">
          Total: {(total * 100).toFixed(0)}% {isValid ? '✓ válido' : '✗ debe sumar 100%'}
        </Alert>
      </Stack>
    </SectionCard>
  );
};

export default FitnessSliders;
