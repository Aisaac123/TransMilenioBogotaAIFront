import {
  MultiSelect,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
} from '@mantine/core';
import { Brain, GitBranch, Scale, Waypoints } from 'lucide-react';
import type {
  AlgorithmMode,
  FitnessWeights,
  IslandParams,
  NormalizationMode,
  OptimizationParams,
} from '../../services/types/optimization.types';
import { SectionCard } from '../../components/ui/ParamField';
import OptionCards from '../../components/ui/OptionCards';
import AhpMatrixInput from './AhpMatrixInput';

// Catálogo de objetivos del ParameterRegistry (backend). Los "core" son los
// que entran al frente por defecto; el resto son implementables adicionales.
const OBJECTIVE_OPTIONS = [
  { value: 'efficiency', label: 'Eficiencia' },
  { value: 'equity', label: 'Equidad' },
  { value: 'coverage', label: 'Cobertura' },
  { value: 'transfers', label: 'Transferencias' },
  { value: 'travel_time_real', label: 'Tiempo de viaje real' },
  { value: 'operating_cost', label: 'Costo operativo' },
  { value: 'route_directness', label: 'Rectitud de ruta' },
  { value: 'economy', label: 'Economía' },
  { value: 'speed', label: 'Velocidad' },
  { value: 'speed_max', label: 'Velocidad máxima' },
  { value: 'accessibility', label: 'Accesibilidad' },
  { value: 'population_density', label: 'Densidad poblacional' },
  { value: 'redundancy', label: 'Redundancia' },
  { value: 'emissions_estimate', label: 'Emisiones estimadas' },
];

const CORE_OBJECTIVES = new Set([
  'efficiency', 'equity', 'coverage', 'transfers',
  'travel_time_real', 'operating_cost', 'route_directness',
]);

interface AlgorithmConfigProps {
  params: OptimizationParams;
  onChange: (params: OptimizationParams) => void;
  disabled: boolean;
}

const AlgorithmConfig = ({ params, onChange, disabled }: AlgorithmConfigProps) => {
  const mode: AlgorithmMode = params.algorithm_mode ?? 'weighted';
  const isNsga = mode === 'nsga2' || mode === 'nsga3';
  const objectives = params.objectives ?? null;
  const normalization: NormalizationMode = params.normalization_mode ?? 'adaptive';
  const islandParams: IslandParams = params.island_params ?? {};
  const islandsEnabled = isNsga && params.island_params != null;

  const patch = (partial: Partial<OptimizationParams>) =>
    onChange({ ...params, ...partial });

  const setMode = (algorithm_mode: AlgorithmMode) => {
    const next: Partial<OptimizationParams> = { algorithm_mode };
    if (algorithm_mode === 'weighted') {
      // weighted no expone island/nsga_params en el contrato v2.
      next.island_params = null;
      next.nsga_params = undefined;
      next.normalization_mode = params.normalization_mode ?? 'static';
    } else {
      next.island_params = params.island_params ?? {};
      next.nsga_params = params.nsga_params ?? { reference_divisions: 4 };
      next.normalization_mode = 'adaptive';
    }
    patch(next);
  };

  // Los pesos AHP llegan por nombre de objetivo; se mapean a los criterios
  // de fitness que coinciden (efficiency, equity, coverage, ...).
  const applyAhpWeights = (weights: Partial<Record<string, number>>) => {
    const merged: FitnessWeights = { ...params.fitness_weights };
    const mutable = merged as unknown as Record<string, number>;
    for (const [name, w] of Object.entries(weights)) {
      if (typeof w === 'number' && name in merged) mutable[name] = w;
    }
    patch({ fitness_weights: merged });
  };

  return (
    <SectionCard
      title="Algoritmo de Optimización"
      description="Cómo se elige la mejor ruta: un solo resultado ponderado, o un menú de opciones equilibradas (NSGA-II/III)"
      icon={<Brain size={18} />}
    >
      <Stack gap="lg">
        <OptionCards
          value={mode}
          onChange={(v) => setMode(v as AlgorithmMode)}
          disabled={disabled}
          options={[
            {
              value: 'weighted',
              label: 'Ponderado',
              description: 'Suma ponderada de criterios con pesos manuales. Un solo "mejor" resultado.',
              icon: <Scale size={17} />,
            },
            {
              value: 'nsga2',
              label: 'NSGA-II',
              description: 'Frente de Pareto por no-dominancia + crowding. Sin restricción de objetivos.',
              icon: <GitBranch size={17} />,
            },
            {
              value: 'nsga3',
              label: 'NSGA-III',
              description: 'Referencia por puntos del simplex (Das-Dennis). Mejor dispersión en muchos objetivos.',
              icon: <Waypoints size={17} />,
            },
          ]}
        />

        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
          <MultiSelect
            label="Objetivos del frente"
            description="Vacío = set núcleo (7 criterios). Solo aplica a NSGA y al ranking TOPSIS."
            placeholder="Todos los objetivos núcleo"
            data={OBJECTIVE_OPTIONS}
            value={objectives ?? []}
            onChange={(v) => patch({ objectives: v.length ? v : null })}
            disabled={disabled}
            searchable
            clearable
          />
          <Select
            label="Normalización"
            description="adaptive: rangos por generación (requerido por NSGA). static: rangos congelados (fitness comparable entre generaciones)."
            data={[
              { value: 'adaptive', label: 'Adaptativa por generación' },
              { value: 'static', label: 'Estática (congelada)' },
            ]}
            value={normalization}
            onChange={(v) => patch({ normalization_mode: (v as NormalizationMode) ?? 'adaptive' })}
            disabled={disabled || isNsga}
            allowDeselect={false}
          />
        </SimpleGrid>

        {isNsga && (
          <Stack gap="md">
            <Switch
              label="Modelo de islas"
              description="Subpoblaciones que evolucionan por separado y migran individuos (secuencial por defecto)."
              checked={islandsEnabled}
              onChange={(e) =>
                patch({
                  island_params: e.currentTarget.checked
                    ? { num_islands: 4, topology: 'ring', migration_interval: 5, migrants_count: 1, migrant_policy: 'crowding', adaptive: true }
                    : null,
                })
              }
              disabled={disabled}
            />
            {islandsEnabled && (
              <SimpleGrid cols={{ base: 2, md: 4 }} spacing="md">
                <NumberInput
                  label="Nº islas"
                  value={islandParams.num_islands ?? 4}
                  onChange={(v) => patch({ island_params: { ...islandParams, num_islands: Number(v) || 4 } })}
                  min={1} max={16} disabled={disabled}
                />
                <Select
                  label="Topología"
                  data={[
                    { value: 'ring', label: 'Anillo' },
                    { value: 'star', label: 'Estrella (hub)' },
                    { value: 'broadcast', label: 'Broadcast' },
                    { value: 'fully_connected', label: 'Totalmente conectada' },
                    { value: 'random', label: 'Aleatoria' },
                  ]}
                  value={islandParams.topology ?? 'ring'}
                  onChange={(v) => patch({ island_params: { ...islandParams, topology: (v as IslandParams['topology']) ?? 'ring' } })}
                  disabled={disabled} allowDeselect={false}
                />
                <NumberInput
                  label="Migración cada N gens"
                  value={islandParams.migration_interval ?? 5}
                  onChange={(v) => patch({ island_params: { ...islandParams, migration_interval: Number(v) || 5 } })}
                  min={1} max={100} disabled={disabled}
                />
                <NumberInput
                  label="Migrantes"
                  value={islandParams.migrants_count ?? 1}
                  onChange={(v) => patch({ island_params: { ...islandParams, migrants_count: Number(v) || 1 } })}
                  min={1} max={20} disabled={disabled}
                />
                <Select
                  label="Política de migrantes"
                  data={[
                    { value: 'crowding', label: 'Crowding (diversidad)' },
                    { value: 'random', label: 'Aleatoria' },
                    { value: 'fitness', label: 'Mejor fitness' },
                  ]}
                  value={islandParams.migrant_policy ?? 'crowding'}
                  onChange={(v) => patch({ island_params: { ...islandParams, migrant_policy: (v as IslandParams['migrant_policy']) ?? 'crowding' } })}
                  disabled={disabled} allowDeselect={false}
                />
                <Select
                  label="Reference divisions (p)"
                  description="Solo NSGA-III: H = C(M+p-1, p-1) puntos de referencia."
                  data={['3', '4', '5', '6'].map((d) => ({ value: d, label: `p = ${d}` }))}
                  value={String(params.nsga_params?.reference_divisions ?? 4)}
                  onChange={(v) => patch({ nsga_params: { reference_divisions: Number(v) || 4 } })}
                  disabled={disabled || mode !== 'nsga3'} allowDeselect={false}
                />
                <Switch
                  label="Migración adaptativa"
                  checked={islandParams.adaptive ?? true}
                  onChange={(e) => patch({ island_params: { ...islandParams, adaptive: e.currentTarget.checked } })}
                  disabled={disabled}
                />
              </SimpleGrid>
            )}
          </Stack>
        )}

        <AhpMatrixInput
          objectives={objectives ?? [...CORE_OBJECTIVES]}
          disabled={disabled}
          onWeightsApplied={applyAhpWeights}
        />
      </Stack>
    </SectionCard>
  );
};

export default AlgorithmConfig;
