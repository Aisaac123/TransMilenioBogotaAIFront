import { useState, useEffect, useCallback, useRef } from 'react';
import type { DashboardResponse } from '../services/types/dashboard.types';
import { dashboardApi } from '../services/api/dashboardApi';

// F-10: refetch periódico — antes el dashboard quedaba congelado con KPIs
// de la primera carga mientras una ejecución seguía corriendo.
const DASHBOARD_REFRESH_MS = 30_000;

export const useDashboardData = () => {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadData = useCallback(async (initial = false) => {
    try {
      if (initial) setIsLoading(true);
      const dashboardData = await dashboardApi.getDashboardData();
      setData(dashboardData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos del panel');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData(true);
    timerRef.current = setInterval(() => { void loadData(); }, DASHBOARD_REFRESH_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [loadData]);

  return { data, isLoading, error, refresh: () => loadData() };
};
