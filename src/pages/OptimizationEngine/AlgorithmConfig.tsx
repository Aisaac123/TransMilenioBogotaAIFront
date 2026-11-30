import {
  Alert,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Switch,
} from '@mantine/core';
import { Brain, GitBranch, Info, Scale, Waypoints } from 'lucide-react';
import type {
  AlgorithmMode,
  IslandParams,
  NormalizationMode,
  OptimizationParams,
} from '../../services/types/optimization.types';
import { FieldLabel, SectionCard } from '../../components/ui/ParamField';
import OptionCards from '../../components/ui/OptionCards';
import CompactMultiSelect from '../../components/ui/CompactMultiSelect';
import { OBJECTIVE_OPTIONS } from '../../config/objectives';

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
      // weighted no expone island/nsga_params en el contrato v2; se conservan
      // en params (buildV2Body los ignora) para no perder la config al volver.
      next.nsga_params = undefined;
      next.normalization_mode = params.normalization_mode ?? 'static';
    } else {
      // NO auto-activar islas: island_params null = apagado hasta que el
      // usuario encienda el switch ({} contaría como activado).
      next.nsga_params = params.nsga_params ?? { reference_divisions: 4 };
      next.normalization_mode = 'adaptive';
    }
    patch(next);
  };

  const isMap = params.mode === 'map';
  const description = isMap
    ? 'Cómo decide el sistema el mejor conjunto de rutas que funcionan bien juntas'
    : 'Cómo decide el sistema la mejor ruta de cada franja';

  return (
    <SectionCard
      title="Algoritmo de Optimización"
      description={description}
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
              description: isMap
                ? 'Elige UN mapa: el conjunto de rutas que mejor combina tus pesos de importancia.'
                : 'Elige UNA ruta: la que mejor combina tus pesos de importancia.',
              icon: <Scale size={17} />,
            },
            {
              value: 'nsga2',
              label: 'NSGA-II',
              description: isMap
                ? 'Te da VARIOS mapas: conjuntos de rutas que equilibran criterios distintos, sin elegir uno solo.'
                : 'Te da VARIAS rutas opciones que equilibran criterios distintos, sin elegir una sola.',
              icon: <GitBranch size={17} />,
            },
            {
              value: 'nsga3',
              label: 'NSGA-III',
              description: isMap
                ? 'Igual que NSGA-II, pero reparte mejor los mapas cuando hay muchos criterios.'
                : 'Igual que NSGA-II, pero reparte mejor las opciones cuando hay muchos criterios.',
              icon: <Waypoints size={17} />,
            },
          ]}
        />

        <SimpleGrid cols={{ base: 1, md: isNsga ? 2 : 1 }} spacing="lg">
          {isNsga && (
            <CompactMultiSelect
              label={<FieldLabel label="Criterios a equilibrar" tooltip="Qué aspectos debe considerar el algoritmo al comparar rutas (ej: cobertura, equidad, costo). Vacío = los 7 criterios principales. Solo aplica a NSGA." />}
              placeholder="Los 7 criterios principales"
              data={OBJECTIVE_OPTIONS}
              value={objectives ?? []}
              onChange={(v) => patch({ objectives: v.length ? v : null })}
              disabled={disabled}
            />
          )}
          {isNsga ? (
            <Alert color="gray" variant="light" icon={<Info size={16} />}>
              La comparación entre criterios se reajusta sola en cada
              generación (requerido por NSGA).
            </Alert>
          ) : (
            <Select
              label={<FieldLabel label="Comparación entre criterios" tooltip="adaptive: los criterios se comparan con la escala del momento (más justo entre generaciones). static: la escala queda fija desde el inicio (el puntaje es comparable de una generación a otra)." />}
              data={[
                { value: 'adaptive', label: 'Se reajusta cada generación' },
                { value: 'static', label: 'Escala fija desde el inicio' },
              ]}
              value={normalization}
              onChange={(v) => patch({ normalization_mode: (v as NormalizationMode) ?? 'adaptive' })}
              disabled={disabled}
              allowDeselect={false}
            />
          )}
        </SimpleGrid>

        {isNsga && (
          <Stack gap="md">
            <Switch
              label={<FieldLabel label="Búsqueda por grupos (islas)" tooltip="Divide la búsqueda en grupos que evolucionan por separado y comparten algunas rutas. Da más variedad de soluciones, pero tarda más." />}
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
              <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
                <NumberInput
                  label={<FieldLabel label="Cantidad de grupos" tooltip="En cuántos grupos se divide la población (2 a 8 suele bastar)." />}
                  value={islandParams.num_islands ?? 4}
                  onChange={(v) => patch({ island_params: { ...islandParams, num_islands: Number(v) || 4 } })}
                  min={1} max={16} disabled={disabled}
                />
                <Select
                  label={<FieldLabel label="Cómo se conectan" tooltip="Cómo intercambian rutas los grupos: anillo (cada uno pasa al siguiente), estrella (todos pasan por uno central), broadcast (todos comparten con todos) o aleatoria." />}
                  data={[
                    { value: 'ring', label: 'Anillo' },
                    { value: 'star', label: 'Estrella (un grupo central)' },
                    { value: 'broadcast', label: 'Todos comparten con todos' },
                    { value: 'fully_connected', label: 'Totalmente conectada' },
                    { value: 'random', label: 'Aleatoria' },
                  ]}
                  value={islandParams.topology ?? 'ring'}
                  onChange={(v) => patch({ island_params: { ...islandParams, topology: (v as IslandParams['topology']) ?? 'ring' } })}
                  disabled={disabled} allowDeselect={false}
                />
                <NumberInput
                  label={<FieldLabel label="Intercambio cada N generaciones" tooltip="Cada cuántas generaciones los grupos intercambian rutas entre sí." />}
                  value={islandParams.migration_interval ?? 5}
                  onChange={(v) => patch({ island_params: { ...islandParams, migration_interval: Number(v) || 5 } })}
                  min={1} max={100} disabled={disabled}
                />
                <NumberInput
                  label={<FieldLabel label="Rutas que migran" tooltip="Cuántas rutas se intercambian en cada migración." />}
                  value={islandParams.migrants_count ?? 1}
                  onChange={(v) => patch({ island_params: { ...islandParams, migrants_count: Number(v) || 1 } })}
                  min={1} max={20} disabled={disabled}
                />
                <Select
                  label={<FieldLabel label="Qué rutas migran" tooltip="Criterio para elegir las rutas que se comparten: las más diferentes (diversidad), al azar, o las de mejor puntaje." />}
                  data={[
                    { value: 'crowding', label: 'Las más diferentes' },
                    { value: 'random', label: 'Al azar' },
                    { value: 'fitness', label: 'Las de mejor puntaje' },
                  ]}
                  value={islandParams.migrant_policy ?? 'crowding'}
                  onChange={(v) => patch({ island_params: { ...islandParams, migrant_policy: (v as IslandParams['migrant_policy']) ?? 'crowding' } })}
                  disabled={disabled} allowDeselect={false}
                />
                {mode === 'nsga3' && (
                  <Select
                    label={<FieldLabel label="Divisiones de referencia (p)" tooltip="Más divisiones = opciones más repartidas en el espectro de criterios, pero exige una población mayor para aprovecharlas." />}
                    data={['3', '4', '5', '6'].map((d) => ({ value: d, label: `p = ${d}` }))}
                    value={String(params.nsga_params?.reference_divisions ?? 4)}
                    onChange={(v) => patch({ nsga_params: { reference_divisions: Number(v) || 4 } })}
                    disabled={disabled} allowDeselect={false}
                  />
                )}
                <Switch
                  label={<FieldLabel label="Intercambio adaptativo" tooltip="Ajusta la frecuencia de intercambio según qué tan diferentes van quedando los grupos (menos cuando ya convergieron)." />}
                  checked={islandParams.adaptive ?? true}
                  onChange={(e) => patch({ island_params: { ...islandParams, adaptive: e.currentTarget.checked } })}
                  disabled={disabled}
                />
              </SimpleGrid>
            )}
          </Stack>
        )}
      </Stack>
    </SectionCard>
  );
};

export default AlgorithmConfig;
