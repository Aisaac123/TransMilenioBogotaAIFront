import { useState } from 'react';
import { Card, Collapse, Group, Stack, Text, UnstyledButton } from '@mantine/core';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import type { BusinessConfig } from '../../services/types/optimization.types';
import { FieldGrid, NumField } from '../../components/ui/ParamField';
import SectionHeader from '../../components/ui/SectionHeader';

interface BusinessParamsProps {
  params: BusinessConfig;
  onChange: (params: BusinessConfig) => void;
  disabled: boolean;
}

interface FieldDef {
  key: keyof BusinessConfig;
  label: string;
  tooltip: string;
  fallback: number;
}

const SECTIONS: { title: string; fields: FieldDef[] }[] = [
  {
    title: 'Horarios Pico',
    fields: [
      { key: 'morning_peak_start', label: 'Inicio pico mañana', tooltip: 'Hora (formato 24h) de inicio del pico de demanda de la mañana.', fallback: 6 },
      { key: 'morning_peak_end', label: 'Fin pico mañana', tooltip: 'Hora (formato 24h) de fin del pico de demanda de la mañana.', fallback: 9 },
      { key: 'afternoon_peak_start', label: 'Inicio pico tarde', tooltip: 'Hora (formato 24h) de inicio del pico de demanda de la tarde.', fallback: 17 },
      { key: 'afternoon_peak_end', label: 'Fin pico tarde', tooltip: 'Hora (formato 24h) de fin del pico de demanda de la tarde.', fallback: 20 },
    ],
  },
  {
    title: 'Velocidades por Tipo de Vía',
    fields: [
      { key: 'urban_default_speed', label: 'Velocidad urbana (km/h)', tooltip: 'Velocidad promedio en vías urbanas.', fallback: 30 },
      { key: 'highway_default_speed', label: 'Velocidad autopista (km/h)', tooltip: 'Velocidad promedio en autopistas y carreteras principales.', fallback: 60 },
      { key: 'trunk_default_speed', label: 'Velocidad troncal (km/h)', tooltip: 'Velocidad promedio en vías troncales del sistema TransMilenio.', fallback: 50 },
      { key: 'residential_default_speed', label: 'Velocidad residencial (km/h)', tooltip: 'Velocidad promedio en zonas residenciales.', fallback: 20 },
      { key: 'max_speed', label: 'Velocidad máxima (km/h)', tooltip: 'Velocidad máxima permitida en cualquier vía.', fallback: 80 },
    ],
  },
  {
    title: 'Límites de Rutas',
    fields: [
      { key: 'min_stops', label: 'Mínimo paradas', tooltip: 'Número mínimo de paradas que debe tener una ruta.', fallback: 2 },
      { key: 'max_stops', label: 'Máximo paradas', tooltip: 'Número máximo de paradas que puede tener una ruta.', fallback: 50 },
      { key: 'min_distance', label: 'Distancia mínima (km)', tooltip: 'Distancia mínima en kilómetros que debe tener una ruta.', fallback: 2 },
      { key: 'max_distance', label: 'Distancia máxima (km)', tooltip: 'Distancia máxima en kilómetros que puede tener una ruta.', fallback: 50 },
    ],
  },
  {
    title: 'Cobertura',
    fields: [
      { key: 'coverage_stop_radius', label: 'Radio cobertura parada (m)', tooltip: 'Radio en metros alrededor de cada parada para calcular cobertura.', fallback: 500 },
      { key: 'coverage_target', label: 'Objetivo cobertura (%)', tooltip: 'Porcentaje objetivo de demanda que debe ser cubierta por el sistema.', fallback: 95 },
    ],
  },
];

const BusinessParams = ({ params, onChange, disabled }: BusinessParamsProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleChange = (field: keyof BusinessConfig, value: number) => {
    onChange({ ...params, [field]: value });
  };

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <UnstyledButton onClick={() => setIsExpanded(!isExpanded)} w="100%">
          <Group justify="space-between">
            <SectionHeader
              title="Configuraciones Adicionales"
              description="Velocidades por tipo de vía, horas pico y límites del mundo real — ajústalo solo si conoces el terreno"
              icon={<SlidersHorizontal size={18} />}
            />
            {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </Group>
        </UnstyledButton>

        <Collapse expanded={isExpanded}>
          <Stack gap="lg">
            {SECTIONS.map((section) => (
              <div key={section.title}>
                <Text
                  size="xs"
                  fw={700}
                  c="dimmed"
                  mb="sm"
                  tt="uppercase"
                  style={{ letterSpacing: '0.08em' }}
                >
                  {section.title}
                </Text>
                <FieldGrid>
                  {section.fields.map(({ key, label, tooltip, fallback }) => (
                    <NumField
                      key={key}
                      label={label}
                      tooltip={tooltip}
                      value={(params[key] as number | undefined) ?? fallback}
                      onChange={(v) => handleChange(key, v)}
                      disabled={disabled}
                    />
                  ))}
                </FieldGrid>
              </div>
            ))}
          </Stack>
        </Collapse>
      </Stack>
    </Card>
  );
};

export default BusinessParams;
