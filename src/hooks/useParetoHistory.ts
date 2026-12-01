import { useEffect, useState } from 'react';
import type { ParetoHistoryResponse } from '../services/types/optimization.types';
import { resultsApi } from '../services/api/resultsApi';

interface ParetoHistoryState {
  forId: string;
  data?: ParetoHistoryResponse;
  error?: string;
}

export const useParetoHistory = (executionId: string | null | undefined) => {
  const [state, setState] = useState<ParetoHistoryState | null>(null);

  useEffect(() => {
    if (!executionId) return;
    let cancelled = false;
    resultsApi
      .getParetoHistory(executionId)
      .then((data) => {
        if (!cancelled) setState({ forId: executionId, data });
      })
      .catch((e) => {
        if (!cancelled) {
          setState({
            forId: executionId,
            error: e instanceof Error ? e.message : 'Error cargando historial Pareto',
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
