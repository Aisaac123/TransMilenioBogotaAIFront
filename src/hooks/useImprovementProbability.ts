import { useEffect, useState } from 'react';
import type { ImprovementProbability } from '../services/types/optimization.types';
import { resultsApi } from '../services/api/resultsApi';

interface State {
  key: string;
  data?: ImprovementProbability;
  error?: string;
}

/**
 * Probabilidad estimada de que la próxima ejecución supere el mejor
 * resultado previo (Julstrom GECCO 2004). Se agrupa por modo y algoritmo.
 */
export const useImprovementProbability = (
  mode: string | null | undefined,
  algorithmMode?: string | null
) => {
  const key = mode ? `${mode}|${algorithmMode ?? ''}` : '';
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    if (!mode) return;
    let cancelled = false;
    resultsApi
      .getImprovementProbability(mode, algorithmMode, 5)
      .then((data) => {
        if (!cancelled) setState({ key, data });
      })
      .catch((e) => {
        if (!cancelled) {
          setState({
            key,
            error: e instanceof Error ? e.message : 'Error cargando probabilidad',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key, mode, algorithmMode]);

  const isCurrent = !!key && state?.key === key;
  return {
    data: isCurrent ? state?.data ?? null : null,
    isLoading: !!key && !isCurrent,
    error: isCurrent ? state?.error ?? null : null,
  };
};
