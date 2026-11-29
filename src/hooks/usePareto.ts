import { useEffect, useState } from 'react';
import type { ParetoResponse } from '../services/types/optimization.types';
import { resultsApi } from '../services/api/resultsApi';

interface ParetoState {
  forId: string;
  data?: ParetoResponse;
  error?: string;
}

export const usePareto = (executionId: string | null | undefined) => {
  const [state, setState] = useState<ParetoState | null>(null);

  useEffect(() => {
    if (!executionId) return;
    let cancelled = false;
    resultsApi
      .getPareto(executionId)
      .then((data) => {
        if (!cancelled) setState({ forId: executionId, data });
      })
      .catch((e) => {
        if (!cancelled) {
          setState({
            forId: executionId,
            error: e instanceof Error ? e.message : 'Error cargando Pareto',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [executionId]);

  const isCurrent = !!executionId && state?.forId === executionId;
  return {
    data: isCurrent ? state?.data ?? null : null,
    isLoading: !!executionId && !isCurrent,
    error: isCurrent ? state?.error ?? null : null,
  };
};
