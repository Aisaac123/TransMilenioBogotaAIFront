import { useState } from 'react';
import { Badge, Button, Card, Collapse, Group, Progress, SimpleGrid, Stack, Text } from '@mantine/core';
import { CheckCircle2, ChevronDown, ChevronUp, Info, Loader2 } from 'lucide-react';
import type { ExecutionInfo, KPIs } from '../../services/types/optimization.types';
import SectionHeader from '../../components/ui/SectionHeader';

interface InformacionEjecucionProps {
  execution: ExecutionInfo;
  kpis: KPIs;
}

const formatNumber = (value?: number | null, decimals: number = 2) => {
  if (value === undefined || value === null) return 'N/A';
  // Decimales acotados en valores grandes (modo mapa): un fitness de
  // 1.007,47 no necesita 6 decimales; uno de 0.757 sí.
  const effective = Math.abs(value) >= 100 ? Math.min(decimals, 2) : decimals;
  return value.toLocaleString('es-CO', { minimumFractionDigits: effective, maximumFractionDigits: effective });
};

const formatPercentage = (value?: number, decimals: number = 0) => {
  if (value === undefined || value === null) return 'N/A';
  return `${value.toFixed(decimals)}%`;
};

const formatDate = (dateString?: string) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleString('es-CO');
};

/** 146 → "2 min 26 s"; 45 → "45 s". */
const formatDuration = (seconds?: number | null) => {
  if (seconds == null) return 'N/A';
  const total = Math.round(seconds);
  if (total < 60) return `${total} s`;
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return secs > 0 ? `${mins} min ${secs} s` : `${mins} min`;
};

const STATUS_META: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  completed: { label: 'Completada', color: 'green', icon: <CheckCircle2 size={13} /> },
  failed: { label: 'Fallida', color: 'red', icon: <Info size={13} /> },
  error: { label: 'Fallida', color: 'red', icon: <Info size={13} /> },
  running: { label: 'En curso', color: 'yellow', icon: <Loader2 size={13} className="icon-spin" /> },
  pending: { label: 'En cola', color: 'blue', icon: <Loader2 size={13} className="icon-spin" /> },
  cancelled: { label: 'Detenida', color: 'orange', icon: <Info size={13} /> },
  canceled: { label: 'Detenida', color: 'orange', icon: <Info size={13} /> },
};

export const ALGORITHM_LABELS: Record<string, string> = {
  weighted: 'Ponderado',
  nsga2: 'NSGA-II',
  nsga3: 'NSGA-III',
};

// 'weighted' en BD = algoritmo ponderado con cromosoma individual
// (alias de 'individual' en el motor v1).
export const MODE_LABELS: Record<string, string> = {
  individual: 'Rutas individuales',
  map: 'Mapa de rutas',
  mapa: 'Mapa de rutas',
  weighted: 'Rutas individuales',
};

/** Interpretación de la brecha del frente (mejor cuanto más bajo, ~1 = uniforme). */
const improvementMeta = (v?: number | null) => {
  if (v == null) return null;
  if (v < 1.4) return { label: 'Frente compacto', color: 'green' };
  if (v < 2.0) return { label: 'Brechas moderadas', color: 'yellow' };
  return { label: 'Amplio espacio por explorar', color: 'red' };
};

interface SpecItem {
  label: string;
  value: string | number;
  mono?: boolean;
  node?: React.ReactNode;
}

const SpecTile = ({ label, value, mono, node }: SpecItem) => (
  <div className="spec-tile">
    <Text size="xs" c="dimmed" tt="uppercase" fw={700} style={{ letterSpacing: '0.06em' }} mb={2}>
      {label}
    </Text>
    {node ?? (
      <Text size="sm" fw={600} ff={mono ? 'monospace' : undefined} style={{ wordBreak: 'break-word' }}>
        {value}
      </Text>
    )}
  </div>
);

const InformacionEjecucion = ({ execution, kpis }: InformacionEjecucionProps) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const statusMeta = STATUS_META[execution.status] ?? { label: execution.status, color: 'gray', icon: <Info size={13} /> };
  const progress = execution.progress ?? 0;
  const isNsga = execution.algorithm_mode === 'nsga2' || execution.algorithm_mode === 'nsga3';
  const improvement = improvementMeta(kpis.improvement_potential);

  const specGroups: { title: string; items: SpecItem[] }[] = [
    {
      title: 'Ejecución',
      items: [
        { label: 'ID de Ejecución', value: execution.execution_id, mono: true },
        { label: 'Modo', value: MODE_LABELS[execution.mode] ?? execution.mode },
        {
          label: 'Algoritmo',
          value: execution.algorithm_mode ?? 'weighted',
          node: (
            <Badge
              color={execution.algorithm_mode === 'weighted' || !execution.algorithm_mode ? 'gray' : 'brand'}
              variant="light"
              size="sm"
              radius="sm"
            >
              {ALGORITHM_LABELS[execution.algorithm_mode ?? 'weighted'] ?? execution.algorithm_mode}
            </Badge>
          ),
        },
        {
          label: 'Estado',
          value: statusMeta.label,
          node: (
            <Badge color={statusMeta.color} variant="light" size="sm" radius="sm" leftSection={statusMeta.icon}>
              {statusMeta.label}
            </Badge>
          ),
        },
        {
          label: 'Progreso',
          value: formatPercentage(execution.progress),
          node: (
            <Group gap="sm" wrap="nowrap">
              <Progress value={progress} size="sm" radius="xl" style={{ flex: 1 }} />
              <Text size="xs" fw={700} ff="monospace">{Math.round(progress)}%</Text>
            </Group>
          ),
        },
        { label: 'Generación Actual', value: execution.current_generation != null ? `${execution.current_generation} / ${execution.total_generations || 'N/A'}` : 'N/A' },
        { label: 'Franja actual', value: execution.current_time_slot != null ? `${execution.current_time_slot} / ${execution.total_time_slots || 'N/A'}` : 'N/A' },
        { label: 'Fecha de Inicio', value: formatDate(execution.started_at) },
        { label: 'Fecha de Finalización', value: formatDate(execution.completed_at) },
        { label: 'Duración', value: formatDuration(execution.duration_seconds) },
        { label: 'Tamaño de Población', value: execution.population_size != null ? execution.population_size : 'N/A' },
      ],
    },
    {
      title: 'Fitness',
      items: [
        { label: 'Mejor Fitness', value: formatNumber(execution.best_fitness, 6), mono: true },
        { label: 'Generación de Convergencia', value: kpis.convergence_generation != null ? kpis.convergence_generation : 'N/A' },
        { label: 'Fitness Inicial', value: formatNumber(kpis.initial_fitness, 6), mono: true },
        { label: 'Mejora de Fitness', value: formatNumber(kpis.fitness_improvement, 6), mono: true },
        { label: 'Mejora de Fitness (%)', value: formatPercentage(kpis.fitness_improvement_pct, 2) },
        { label: 'Fitness Promedio de Población', value: formatNumber(kpis.avg_fitness_population, 6), mono: true },
        { label: 'Peor Fitness', value: formatNumber(kpis.worst_fitness, 6), mono: true },
        { label: 'Diversidad de Población', value: formatNumber(kpis.population_diversity, 4) },
        { label: 'Fitness promedio por franja', value: formatNumber(kpis.avg_fitness_per_slot, 6), mono: true },
      ],
    },
    {
      title: 'Rutas',
      items: [
        { label: 'Número de Rutas Generadas', value: kpis.num_routes_generated != null ? kpis.num_routes_generated : 'N/A' },
        { label: 'Promedio de Paradas por Ruta', value: formatNumber(kpis.avg_stops_per_route, 1) },
        { label: 'Franjas completadas', value: kpis.completed_time_slots != null ? kpis.completed_time_slots : 'N/A' },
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
        { label: 'Generaciones para Threshold', value: kpis.generations_to_threshold != null ? kpis.generations_to_threshold : 'N/A' },
        // Métricas del frente de Pareto: solo tienen sentido en NSGA-II/III.
        ...(isNsga
          ? [
              {
                label: 'Cobertura del frente (HV)',
                value: formatNumber(kpis.hypervolume, 4),
                mono: true,
              },
              { label: 'Spacing del frente', value: formatNumber(kpis.spacing_metric, 4) },
              {
                label: 'Potencial de mejora',
                value: formatNumber(kpis.improvement_potential, 2),
                mono: true,
                node: improvement ? (
                  <Group gap="xs" wrap="nowrap">
                    <Text size="sm" fw={600} ff="monospace">
                      {formatNumber(kpis.improvement_potential, 2)}
                    </Text>
                    <Badge size="sm" variant="light" color={improvement.color} radius="sm">
                      {improvement.label}
                    </Badge>
                  </Group>
                ) : undefined,
              },
            ]
          : []),
      ],
    },
  ];

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="xl">
        <SectionHeader title="Información de Ejecución" icon={<Info size={18} />} />
        {specGroups.map((group) => {
          const grid = (
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
              {group.items.map((item) => (
                <SpecTile key={item.label} {...item} />
              ))}
            </SimpleGrid>
          );
          // Las métricas internas del algoritmo (hamming, entropía, presión
          // de selección…) son diagnóstico técnico: colapsadas por defecto.
          if (group.title === 'Algoritmo') {
            return (
              <div key={group.title}>
                <Button
                  variant="subtle"
                  size="compact-sm"
                  onClick={() => setShowAdvanced((v) => !v)}
                  leftSection={showAdvanced ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  rightSection={
                    <Badge size="sm" variant="light" color="gray" radius="sm">
                      {group.items.length}
                    </Badge>
                  }
                >
                  {group.title} — métricas internas
                </Button>
                <Collapse expanded={showAdvanced}>{grid}</Collapse>
              </div>
            );
          }
          return (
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
              {group.title === 'Fitness' && (
                <Text size="xs" c="dimmed" mb="sm">
                  El fitness es relativo a esta ruta, franja y ejecución (cada worker
                  normaliza con sus propios rangos). Para comparar entre ejecuciones
                  usa las métricas raw del frente Pareto.
                </Text>
              )}
              {grid}
            </div>
          );
        })}
      </Stack>
    </Card>
  );
};

export default InformacionEjecucion;
