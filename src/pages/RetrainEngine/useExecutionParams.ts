import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { resultsApi } from '../../services/api/resultsApi';
import type { BusinessConfig, FitnessWeights, GAParams, OptimizationParams } from '../../services/types/optimization.types';
import { defaultOptimizationParams } from '../../config/defaultOptimizationParams';

type SetParams = Dispatch<SetStateAction<OptimizationParams>>;
type SetDistanceBias = Dispatch<SetStateAction<unknown>>;
type SetError = Dispatch<SetStateAction<string | null>>;

const WEIGHT_KEYS: (keyof FitnessWeights)[] = [
  'efficiency', 'economy', 'equity', 'coverage', 'transfers', 'speed',
  'speed_max', 'route_directness', 'travel_time_real', 'operating_cost',
  'accessibility', 'population_density', 'redundancy', 'emissions_estimate',
];

const ISLAND_DEFAULTS = {
  num_islands: 4, topology: 'ring' as const, migration_interval: 5,
  migrants_count: 1, migrant_policy: 'crowding' as const, adaptive: true,
};

interface ExecutionParamsDeps {
  setParams: SetParams;
  setDistanceBiasOverride: SetDistanceBias;
  setError: SetError;
}

/**
 * Restaura los parámetros de una ejecución completada en el formulario de
 * retrain, bloque a bloque (GA, operacionales, técnicos, pesos, negocio,
 * modo cromosoma y multi-objetivo). Conserva la forma original de
 * distance_bias_km (F-02) y los 14 criterios de fitness_weights (F-01).
 */
export const useExecutionParams = ({
  setParams,
  setDistanceBiasOverride,
  setError,
}: ExecutionParamsDeps) =>
  useCallback(async (executionId: string) => {
    try {
      const results = await resultsApi.getResults(executionId);

      if (results.ga_config) {
        const gaConfig = results.ga_config;
        // F-02: reenviar distance_bias_km con su forma original. Solo se
        // vuelca al formulario si es una lista de rangos editable (un
        // rango suelto se normaliza a lista de uno); el resto
        // (escalar/tupla/preset) viaja por distanceBiasOverride.
        const storedBias: unknown = gaConfig.distance_bias_km
          ?? results.parameters?.distance_bias_km;
        const isPlainRange = (v: unknown): v is { min: number; max: number; weight?: number } =>
          !!v && typeof v === 'object' && !Array.isArray(v)
          && 'min' in v && 'max' in v;
        const biasAsList: unknown = isPlainRange(storedBias) ? [storedBias] : storedBias;
        const isRangeList = Array.isArray(biasAsList)
          && biasAsList.every(isPlainRange);
        setDistanceBiasOverride(isRangeList ? undefined : (storedBias ?? undefined));
        setParams(prev => {
          const distanceBias = isRangeList
            ? (biasAsList as typeof prev.parameters.distance_bias_km)
            : prev.parameters.distance_bias_km;

          return {
            ...prev,
            parameters: {
              ...prev.parameters,
              population_size: gaConfig.population_size ?? prev.parameters.population_size,
              generations: gaConfig.generations ?? prev.parameters.generations,
              mutation_rate: gaConfig.mutation_rate ?? prev.parameters.mutation_rate,
              crossover_rate: gaConfig.crossover_rate ?? prev.parameters.crossover_rate,
              elitism_count: gaConfig.elitism_count ?? prev.parameters.elitism_count,
              tournament_size: gaConfig.tournament_size ?? prev.parameters.tournament_size,
              min_route_length: gaConfig.min_route_length ?? prev.parameters.min_route_length,
              max_route_length: gaConfig.max_route_length ?? prev.parameters.max_route_length,
              distance_bias_km: distanceBias,
              max_travel_time_min: gaConfig.max_travel_time_min ?? prev.parameters.max_travel_time_min
            }
          };
        });
      }

      if (results.operational_config) {
        const operationalConfig = results.operational_config;
        setParams(prev => ({
          ...prev,
          operational: {
            service_hours_start: operationalConfig.service_hours_start ?? prev.operational.service_hours_start,
            service_hours_end: operationalConfig.service_hours_end ?? prev.operational.service_hours_end,
            time_slot_interval: operationalConfig.time_slot_interval ?? prev.operational.time_slot_interval,
            num_routes_per_slot: operationalConfig.num_routes_per_slot ?? prev.operational.num_routes_per_slot,
            enable_time_slots: operationalConfig.enable_time_slots ?? prev.operational.enable_time_slots
          },
          parameters: {
            ...prev.parameters,
            bus_capacity: operationalConfig.bus_capacity ?? prev.parameters.bus_capacity
          }
        }));
      }

      if (results.technical_config) {
        const technicalConfig = results.technical_config;
        setParams(prev => ({
          ...prev,
          parameters: {
            ...prev.parameters,
            checkpoint_interval: technicalConfig.checkpoint_interval ?? prev.parameters.checkpoint_interval,
            log_interval: technicalConfig.log_interval ?? prev.parameters.log_interval,
            demand_sample_ratio: technicalConfig.demand_sample_ratio ?? prev.parameters.demand_sample_ratio,
            demand_filter_threshold: technicalConfig.demand_filter_threshold ?? prev.parameters.demand_filter_threshold,
            enable_numpy_vectorization: technicalConfig.enable_numpy_vectorization ?? prev.parameters.enable_numpy_vectorization,
            enable_spatial_index: technicalConfig.enable_spatial_index ?? prev.parameters.enable_spatial_index,
            enable_performance_timer: technicalConfig.enable_performance_timer ?? prev.parameters.enable_performance_timer
          },
          visualization_config: {
            visualization_graph: technicalConfig.visualization_graph || (prev.visualization_config?.visualization_graph || 'integrated_osm'),
            enable_visualization: technicalConfig.enable_visualization ?? (prev.visualization_config?.enable_visualization ?? true)
          }
        }));
      }

      // GA params sin columna C6 (request-only o toggles del registry):
      // el backend los expone en results.parameters desde
      // config_resolved.parameters del snapshot v2. Sin este restore un
      // retrain perdía connectivity_penalty, seeding_*, random_seed y
      // enable_population_fitness_history aunque la ejecución los usó.
      const snapParams = results.parameters;
      if (snapParams) {
        const pick = <K extends keyof GAParams>(key: K): GAParams[K] | undefined => {
          const v = snapParams[key as string];
          return v != null ? (v as GAParams[K]) : undefined;
        };
        const extra: Partial<GAParams> = {};
        const connectivityPenalty = pick('connectivity_penalty');
        if (connectivityPenalty !== undefined) extra.connectivity_penalty = connectivityPenalty;
        const connectivityValidation = pick('enable_connectivity_validation');
        if (connectivityValidation !== undefined) extra.enable_connectivity_validation = connectivityValidation;
        const fitnessHistory = pick('enable_population_fitness_history');
        if (fitnessHistory !== undefined) extra.enable_population_fitness_history = fitnessHistory;
        const seedingStrategy = pick('seeding_strategy');
        if (seedingStrategy !== undefined) extra.seeding_strategy = seedingStrategy;
        const seedingRatios = pick('seeding_ratios');
        if (seedingRatios !== undefined) extra.seeding_ratios = seedingRatios;
        const randomSeed = pick('random_seed');
        if (randomSeed !== undefined) extra.random_seed = randomSeed;
        if (Object.keys(extra).length > 0) {
          setParams(prev => ({
            ...prev,
            parameters: { ...prev.parameters, ...extra },
          }));
        }
      }

      if (results.fitness_weights) {
        const fitnessWeights = results.fitness_weights;
        // F-01: el backend ya devuelve los 14 criterios normalizados
        // (CriteriaWeights.to_dict). Antes se sumaban solo 6 y el
        // "remanente" se repartía entre 8 — un retrain "igual" corría con
        // pesos distintos a los de la ejecución original.
        const restored = Object.fromEntries(
          WEIGHT_KEYS
            .filter(key => fitnessWeights[key] != null)
            .map(key => [key, fitnessWeights[key] as number])
        ) as Partial<FitnessWeights>;
        if (Object.keys(restored).length > 0) {
          setParams(prev => ({
            ...prev,
            fitness_weights: { ...prev.fitness_weights, ...restored },
          }));
        }
      }

      // Restaurar los bloques de config persistidos (C6). Antes solo se
      // intentaba rescatar business vía `results.parameters`, que mezcla
      // campos GA/operacionales y nunca contiene claves de negocio — el
      // business_config siempre se perdía en retrain.
      const blockPatch: Partial<OptimizationParams> = {};
      if (results.business_config) {
        blockPatch.business_config = {
          ...defaultOptimizationParams.business_config,
          ...results.business_config,
        } as BusinessConfig;
      }
      if (results.parallel_config) {
        blockPatch.parallel_config = {
          ...defaultOptimizationParams.parallel_config,
          ...results.parallel_config,
        };
      }
      if (results.output_config) {
        blockPatch.output_config = {
          ...defaultOptimizationParams.output_config,
          ...results.output_config,
        };
      }
      if (Object.keys(blockPatch).length > 0) {
        setParams(prev => ({ ...prev, ...blockPatch }));
      }

      // Restaurar modo cromosoma + bloque multi-objetivo del snapshot
      // (request v2). Sin esto, reentrenar una ejecución 'map' o NSGA
      // degradaría a 'individual'/'weighted' porque `mode` del config
      // sobreescribe optimization_mode en apply_config_dict.
      const chromosomeMode = results.multi_objective?.optimization_mode
        ?? (results.execution?.mode === 'map' ? 'map' : results.execution?.mode === 'mapa' ? 'map' : 'individual');
      const mo = results.multi_objective;
      if (mo) {
        const isNsga = mo.algorithm_mode === 'nsga2' || mo.algorithm_mode === 'nsga3';
        // `island` viaja como flag booleano; island_params puede venir {}.
        // Si venía vacío, el backend aplicó los defaults de IslandParams
        // (num_islands=4, ring, ...): hay que reenviarlos o el retrain
        // resolvería num_islands=1 y apagaría las islas.
        // El backend enciende islas con `island OR island_params` (OR
        // inclusivo), así que el flag solo no basta para apagarlas.
        const islandEnabled = isNsga && (mo.island === true || mo.island_params != null);
        setParams(prev => ({
          ...prev,
          mode: chromosomeMode,
          algorithm_mode: mo.algorithm_mode ?? prev.algorithm_mode,
          objectives: mo.objectives ?? prev.objectives,
          normalization_mode: mo.normalization_mode ?? prev.normalization_mode,
          nsga_params: mo.nsga_params ?? prev.nsga_params,
          island_params: islandEnabled ? { ...ISLAND_DEFAULTS, ...(mo.island_params ?? {}) } : null,
          // Pesos TOPSIS del AHP: sin restaurarlos el retrain correría con
          // ranking no ponderado aunque la ejecución original sí lo usó.
          objective_weights: mo.objective_weights ?? prev.objective_weights,
        }));
      } else {
        setParams(prev => ({
          ...prev,
          mode: chromosomeMode,
          ...(results.execution?.algorithm_mode
            ? { algorithm_mode: results.execution.algorithm_mode }
            : {}),
        }));
      }

    } catch {
      setError('Error al cargar los parámetros de la ejecución seleccionada.');
    }
  }, [setParams, setDistanceBiasOverride, setError]);
