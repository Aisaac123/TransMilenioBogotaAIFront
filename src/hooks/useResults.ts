import { useState, useEffect } from 'react';
import type { OptimizationResults } from '../services/types/optimization.types';
import { resultsApi } from '../services/api/resultsApi';

interface ResultsState {
  forId: string;
  data?: OptimizationResults;
  error?: string;
}

export const useResults = (executionId?: string, refreshKey = 0) => {
  const [state, setState] = useState<ResultsState | null>(null);

  useEffect(() => {
    if (!executionId) return;
    let cancelled = false;
    resultsApi
      .getResults(executionId)
      .then((data) => {
        if (!cancelled) setState({ forId: executionId, data });
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            forId: executionId,
            error: err instanceof Error ? err.message : 'Error al cargar los resultados',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [executionId, refreshKey]);

  const isCurrent = !!executionId && state?.forId === executionId;
  return {
    data: isCurrent ? state?.data ?? null : null,
    isLoading: !!executionId && !isCurrent,
    error: isCurrent ? state?.error ?? null : null,
  };
};
