import { Card, SimpleGrid, Stack, Text } from '@mantine/core';
import { Info } from 'lucide-react';
import type { ExecutionInfo, KPIs } from '../../services/types/optimization.types';
import SectionHeader from '../../components/ui/SectionHeader';

interface InformacionEjecucionProps {
  execution: ExecutionInfo;
  kpis: KPIs;
}

const formatNumber = (value?: number, decimals: number = 2) => {
  if (value === undefined || value === null) return 'N/A';
  return value.toLocaleString('es-CO', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

const formatPercentage = (value?: number, decimals: number = 0) => {
  if (value === undefined || value === null) return 'N/A';
  return `${value.toFixed(decimals)}%`;
};

const formatDate = (dateString?: string) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleString('es-CO');
};

interface SpecItem {
  label: string;
  value: string | number;
  mono?: boolean;
}

const SpecTile = ({ label, value, mono }: SpecItem) => (
  <div
    style={{
      padding: '10px 12px',
      borderRadius: 'var(--mantine-radius-md)',
      border: '1px solid var(--mantine-color-default-border)',
      backgroundColor: 'color-mix(in srgb, var(--mantine-color-default-hover) 40%, transparent)',
    }}
  >
    <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }} mb={2}>
      {label}
    </Text>
    <Text size="sm" fw={600} ff={mono ? 'monospace' : undefined} style={{ wordBreak: 'break-word' }}>
      {value}
    </Text>
  </div>
);

const InformacionEjecucion = ({ execution, kpis }: InformacionEjecucionProps) => {
  const specGroups: { title: string; items: SpecItem[] }[] = [
    {
      title: 'Ejecución',
      items: [
        { label: 'ID de Ejecución', value: execution.execution_id, mono: true },
        { label: 'Modo', value: execution.mode },
        { label: 'Estado', value: execution.status },
        { label: 'Progreso', value: formatPercentage(execution.progress) },
        { label: 'Generación Actual', value: execution.current_generation !== undefined ? `${execution.current_generation} / ${execution.total_generations || 'N/A'}` : 'N/A' },
        { label: 'Time Slot Actual', value: execution.current_time_slot !== undefined ? `${execution.current_time_slot} / ${execution.total_time_slots || 'N/A'}` : 'N/A' },
        { label: 'Fecha de Inicio', value: formatDate(execution.started_at) },
        { label: 'Fecha de Finalización', value: formatDate(execution.completed_at) },
        { label: 'Duración (segundos)', value: formatNumber(execution.duration_seconds, 0) },
        { label: 'Tamaño de Población', value: execution.population_size !== undefined ? execution.population_size : 'N/A' },
      ],
    },
    {
      title: 'Fitness',
      items: [
        { label: 'Mejor Fitness', value: formatNumber(execution.best_fitness, 6), mono: true },
        { label: 'Generación de Convergencia', value: kpis.convergence_generation !== undefined ? kpis.convergence_generation : 'N/A' },
        { label: 'Fitness Inicial', value: formatNumber(kpis.initial_fitness, 6), mono: true },
        { label: 'Mejora de Fitness', value: formatNumber(kpis.fitness_improvement, 6), mono: true },
        { label: 'Mejora de Fitness (%)', value: formatPercentage(kpis.fitness_improvement_pct, 2) },
        { label: 'Fitness Promedio de Población', value: formatNumber(kpis.avg_fitness_population, 6), mono: true },
        { label: 'Peor Fitness', value: formatNumber(kpis.worst_fitness, 6), mono: true },
        { label: 'Diversidad de Población', value: formatNumber(kpis.population_diversity, 4) },
        { label: 'Fitness Promedio por Time Slot', value: formatNumber(kpis.avg_fitness_per_slot, 6), mono: true },
      ],
    },
    {
      title: 'Rutas',
      items: [
        { label: 'Número de Rutas Generadas', value: kpis.num_routes_generated !== undefined ? kpis.num_routes_generated : 'N/A' },
        { label: 'Promedio de Paradas por Ruta', value: formatNumber(kpis.avg_stops_per_route, 1) },
        { label: 'Time Slots Completados', value: kpis.completed_time_slots !== undefined ? kpis.completed_time_slots : 'N/A' },
      ],
    },
    {
      title: 'Algoritmo',
      items: [
        { label: 'Tiempo por Generación (s)', value: formatNumber(kpis.time_per_generation, 1) },
        { label: 'Tasa de Mutación Efectiva', value: formatNumber(kpis.effective_mutation_rate, 1) },
        { label: 'Tasa de Cruza Efectiva', value: formatNumber(kpis.effective_crossover_rate, 1) },
        { label: 'Distancia de Hamming Promedio', value: formatNumber(kpis.hamming_distance_avg, 4) },
        { label: 'Entropía Genética', value: formatNumber(kpis.genetic_entropy, 4) },
        { label: 'Presión de Selección', value: formatNumber(kpis.selection_pressure, 4) },
        { label: 'Tasa de Convergencia', value: formatNumber(kpis.convergence_rate, 4) },
        { label: 'Generaciones para Threshold', value: kpis.generations_to_threshold !== undefined ? kpis.generations_to_threshold : 'N/A' },
        { label: 'Hipervolumen', value: formatNumber(kpis.hypervolume, 6), mono: true },
        { label: 'Spacing Metric', value: formatNumber(kpis.spacing_metric, 4) },
        { label: 'Último Checkpoint', value: kpis.last_checkpoint || 'N/A', mono: true },
      ],
    },
  ];

  return (
    <Card withBorder padding="lg" radius="lg">
      <Stack gap="xl">
        <SectionHeader title="Información de Ejecución" icon={<Info size={18} />} />
        {specGroups.map((group) => (
          <div key={group.title}>
            <Text
              size="xs"
              fw={700}
              c="dimmed"
              tt="uppercase"
              mb="sm"
              style={{ letterSpacing: '0.08em' }}
            >
              {group.title}
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
              {group.items.map((item) => (
                <SpecTile key={item.label} {...item} />
              ))}
            </SimpleGrid>
          </div>
        ))}
      </Stack>
    </Card>
  );
};

export default InformacionEjecucion;
