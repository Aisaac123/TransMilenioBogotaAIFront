import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Group,
  MultiSelect,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Brain, GitBranch, Scale, Sigma, Waypoints } from 'lucide-react';
import type {
  AlgorithmMode,
  FitnessWeights,
  IslandParams,
  NormalizationMode,
  OptimizationParams,
} from '../../services/types/optimization.types';
import { optimizationApi } from '../../services/api/optimizationApi';
import { SectionCard } from '../../components/ui/ParamField';
import OptionCards from '../../components/ui/OptionCards';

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

// Pares con correlación conocida (espejo de CORRELATIONS del registry).
const CORRELATED_GROUPS: Record<string, string[]> = {
  eff_econ: ['efficiency', 'economy'],
  time_direct: ['travel_time_real', 'route_directness'],
};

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

  const [ahpMatrix, setAhpMatrix] = useState('');
  const [ahpLoading, setAhpLoading] = useState(false);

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

  const correlationHints = (() => {
    const selected = objectives ?? [...CORE_OBJECTIVES];
    const hints: string[] = [];
    for (const [group, members] of Object.entries(CORRELATED_GROUPS)) {
      const present = members.filter((m) => selected.includes(m));
      if (present.length === members.length) {
        hints.push(`${group}: ${present.join(' + ')} están correlacionados — el frente puede degenerar en esa dirección.`);
      }
    }
    return hints;
  })();

  const applyAhpPreset = async () => {
    // Matriz pareada simple sobre los objetivos seleccionados: escala
    // Saaty 1-9 capturada como texto "i,j,valor" por línea? -> UX simple:
    // textarea con filas CSV de la matriz triangular superior.
    try {
      const rows = ahpMatrix.trim().split('\n').map((l) =>
        l.split(',').map((v) => parseFloat(v.trim()))
      );
      if (!rows.length || rows.some((r) => r.some((v) => !Number.isFinite(v)))) {
        notifications.show({ color: 'red', message: 'Matriz AHP inválida: usa filas CSV numéricas.' });
        return;
      }
      setAhpLoading(true);
      const selected = objectives ?? [...CORE_OBJECTIVES];
      const res = await optimizationApi.ahpWeights(rows, selected);
      if (!res.consistent) {
        notifications.show({ color: 'yellow', title: 'AHP inconsistente', message: res.warnings[0] ?? `CR=${res.cr}` });
      } else {
        notifications.show({ color: 'green', title: 'Pesos AHP aplicados', message: `CR=${res.cr}` });
      }
      // Mapear pesos AHP a fitness_weights (los criterios coinciden por nombre).
      const weights: FitnessWeights = { ...params.fitness_weights };
      const mutable = weights as unknown as Record<string, number>;
      for (const [name, w] of Object.entries(res.weights)) {
        if (name in weights) mutable[name] = w;
      }
      patch({ fitness_weights: weights });
    } catch (e) {
      notifications.show({ color: 'red', message: e instanceof Error ? e.message : 'Error AHP' });
    } finally {
      setAhpLoading(false);
    }
  };

  return (
    <SectionCard
      title="Algoritmo de Optimización"
      description="Escalar ponderado o multi-objetivo (NSGA-II / NSGA-III con frente de Pareto)"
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

        {correlationHints.length > 0 && (
          <Alert color="yellow" variant="light" title="Correlación conocida">
            <Stack gap={4}>
              {correlationHints.map((h) => <Text key={h} size="xs">{h}</Text>)}
            </Stack>
          </Alert>
        )}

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

        <Stack gap="sm">
          <Group gap="xs">
            <Sigma size={15} />
            <Text size="sm" fw={600}>Preset AHP (pesos por comparación pareada)</Text>
            <Badge size="sm" variant="light" color="gray">opcional</Badge>
          </Group>
          <Text size="xs" c="dimmed">
            Pega la matriz de comparación pareada (filas CSV, valores 1-9). Los pesos resultantes se aplican a los criterios de fitness con el mismo nombre.
          </Text>
          <textarea
            value={ahpMatrix}
            onChange={(e) => setAhpMatrix(e.currentTarget.value)}
            placeholder={'1,3,5\n0.333,1,2\n0.2,0.5,1'}
            rows={3}
            style={{
              fontFamily: 'monospace', fontSize: 12, padding: 8,
              borderRadius: 8, border: '1px solid var(--mantine-color-gray-4)',
              background: 'var(--mantine-color-body)', color: 'inherit',
            }}
            disabled={disabled}
          />
          <Group>
            <Button
              size="xs" variant="light" loading={ahpLoading}
              onClick={applyAhpPreset} disabled={disabled || !ahpMatrix.trim()}
            >
              Calcular pesos AHP
            </Button>
          </Group>
        </Stack>
      </Stack>
    </SectionCard>
  );
};

export default AlgorithmConfig;
