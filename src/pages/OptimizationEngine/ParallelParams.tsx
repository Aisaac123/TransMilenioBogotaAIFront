import { useState } from 'react';
import { Card, Collapse, Group, Stack, Text, UnstyledButton } from '@mantine/core';
import { ChevronDown, ChevronUp, Cpu } from 'lucide-react';
import type { ParallelConfig } from '../../services/types/optimization.types';
import { BoolField, FieldGrid, NumField } from '../../components/ui/ParamField';
import SectionHeader from '../../components/ui/SectionHeader';

interface ParallelParamsProps {
  params: ParallelConfig;
  onChange: (params: ParallelConfig) => void;
  disabled: boolean;
}

interface NumDef {
  key: keyof ParallelConfig;
  label: string;
  tooltip: string;
  fallback: number;
  decimalScale?: number;
  step?: number;
}

interface BoolDef {
  key: keyof ParallelConfig;
  label: string;
  tooltip: string;
  fallback: boolean;
}

const SECTIONS: {
  title: string;
  nums?: NumDef[];
  bools?: BoolDef[];
}[] = [
  {
    title: 'Workers',
    nums: [
      { key: 'num_workers', label: 'Workers', tooltip: 'Número de workers del pool que esta ejecución puede tomar en paralelo.', fallback: 16 },
      { key: 'min_workers', label: 'Workers mín.', tooltip: 'Mínimo de workers cuando el escalado dinámico está activo.', fallback: 2 },
      { key: 'max_workers', label: 'Workers máx.', tooltip: 'Máximo de workers cuando el escalado dinámico está activo.', fallback: 15 },
      { key: 'ideal_workers', label: 'Workers objetivo', tooltip: 'Conteo de workers al que el escalado dinámico intenta converger.', fallback: 8 },
      { key: 'consecutive_threshold', label: 'Umbral consecutivo', tooltip: 'Muestras consecutivas fuera de rango antes de ajustar el pool.', fallback: 2 },
    ],
    bools: [
      { key: 'enable_dynamic_workers', label: 'Escalado dinámico', tooltip: 'Ajusta el número de workers en caliente según CPU/memoria.', fallback: false },
    ],
  },
  {
    title: 'Monitoreo de Recursos',
    nums: [
      { key: 'monitoring_interval', label: 'Intervalo (s)', tooltip: 'Segundos entre lecturas del monitor de recursos.', fallback: 10, decimalScale: 0 },
      { key: 'adjustment_cooldown', label: 'Cooldown (s)', tooltip: 'Pausa mínima entre ajustes del pool dinámico.', fallback: 10, decimalScale: 0 },
      { key: 'max_cpu_percent', label: 'CPU máx. (%)', tooltip: 'Techo de CPU antes de aplicar throttle.', fallback: 95, decimalScale: 0 },
      { key: 'max_memory_percent', label: 'RAM máx. (%)', tooltip: 'Techo de memoria antes de aplicar throttle.', fallback: 95, decimalScale: 0 },
      { key: 'throttle_factor', label: 'Factor throttle', tooltip: 'Fracción de velocidad al throttlear (0.5 = mitad).', fallback: 0.5, step: 0.05 },
      { key: 'ideal_cpu_percent', label: 'CPU objetivo (%)', tooltip: 'CPU objetivo del escalado dinámico.', fallback: 70, decimalScale: 0 },
      { key: 'ideal_memory_percent', label: 'RAM objetivo (%)', tooltip: 'Memoria objetivo del escalado dinámico.', fallback: 70, decimalScale: 0 },
      { key: 'prolonged_usage_threshold', label: 'Uso prolongado (s)', tooltip: 'Segundos de uso sostenido alto antes de escalar.', fallback: 300, decimalScale: 0 },
    ],
    bools: [
      { key: 'enable_monitoring', label: 'Monitoreo activo', tooltip: 'Activa el monitor de recursos del motor.', fallback: true },
      { key: 'log_resource_usage', label: 'Log de recursos', tooltip: 'Escribe el uso de CPU/RAM en el log de la ejecución.', fallback: true },
      { key: 'throttle_on_limit', label: 'Throttle al límite', tooltip: 'Reduce la velocidad de evaluación al llegar al techo de recursos.', fallback: true },
    ],
  },
];

const ParallelParams = ({ params, onChange, disabled }: ParallelParamsProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleNum = (key: keyof ParallelConfig, value: number) => {
    onChange({ ...params, [key]: value });
  };

  const handleBool = (key: keyof ParallelConfig, checked: boolean) => {
    onChange({ ...params, [key]: checked });
  };

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <UnstyledButton onClick={() => setIsExpanded(!isExpanded)} w="100%">
          <Group justify="space-between">
            <SectionHeader
              title="Paralelismo"
              description="Workers y monitoreo de recursos del motor — valores por defecto salvo que sepas qué ajustar"
              icon={<Cpu size={18} />}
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
                  {(section.nums ?? []).map(({ key, label, tooltip, fallback, decimalScale, step }) => (
                    <NumField
                      key={key}
                      label={label}
                      tooltip={tooltip}
                      value={(params[key] as number | undefined) ?? fallback}
                      onChange={(v) => handleNum(key, v)}
                      disabled={disabled}
                      decimalScale={decimalScale}
                      step={step}
                      min={key === 'throttle_factor' ? 0 : undefined}
                      max={key === 'throttle_factor' ? 1 : undefined}
                    />
                  ))}
                  {(section.bools ?? []).map(({ key, label, tooltip, fallback }) => (
                    <BoolField
                      key={key}
                      label={label}
                      tooltip={tooltip}
                      checked={(params[key] as boolean | undefined) ?? fallback}
                      onChange={(v) => handleBool(key, v)}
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

export default ParallelParams;
