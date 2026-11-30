import { Clock } from 'lucide-react';
import type { OperationalParams as OperationalParamsData } from '../../services/types/optimization.types';
import { BoolField, FieldGrid, NumField, SectionCard } from '../../components/ui/ParamField';

interface OperationalParamsProps {
  params: OperationalParamsData;
  onChange: (params: OperationalParamsData) => void;
  disabled: boolean;
}

const OperationalParams = ({ params, onChange, disabled }: OperationalParamsProps) => {
  const handleChange = (field: keyof OperationalParamsData, value: number | boolean) => {
    onChange({ ...params, [field]: value });
  };

  return (
    <SectionCard
      title="Parámetros Operativos"
      description="Horario del sistema y franjas de análisis. Activa franjas si la demanda cambia mucho entre mañana y tarde"
      icon={<Clock size={18} />}
    >
      <FieldGrid>
        <NumField
          label="Hora inicio servicio"
          tooltip="Hora (formato 24h) en la que inicia el servicio de transporte. Define el inicio del horario operativo."
          value={params.service_hours_start}
          onChange={(v) => handleChange('service_hours_start', v)}
          disabled={disabled}
        />
        <NumField
          label="Hora fin servicio"
          tooltip="Hora (formato 24h) en la que termina el servicio de transporte. Define el fin del horario operativo."
          value={params.service_hours_end}
          onChange={(v) => handleChange('service_hours_end', v)}
          disabled={disabled}
        />
        <NumField
          label="Intervalo slot tiempo (min)"
          tooltip="Duración en minutos de cada franja horaria para análisis de demanda. Valores menores dividen el día en más franjas."
          value={params.time_slot_interval}
          onChange={(v) => handleChange('time_slot_interval', v)}
          disabled={disabled}
        />
        <NumField
          label="Rutas por franja horaria"
          tooltip="Número de rutas a generar por cada franja horaria. Afecta la densidad del servicio en cada periodo."
          value={params.num_routes_per_slot}
          onChange={(v) => handleChange('num_routes_per_slot', v)}
          disabled={disabled}
        />
        <BoolField
          label="Habilitar franjas horarias de tiempo"
          tooltip="Divide el día en franjas horarias para análisis detallado de demanda por periodo. Útil para identificar picos de demanda."
          checked={params.enable_time_slots}
          onChange={(v) => handleChange('enable_time_slots', v)}
          disabled={disabled}
        />
      </FieldGrid>
    </SectionCard>
  );
};

export default OperationalParams;
