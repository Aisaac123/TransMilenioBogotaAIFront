/** Replica de ``num_time_slots`` del backend (ceil sobre horas totales). */

export interface FranjaWindow {
  start: number;
  end: number;
}

/** 6.5 → "06:30"; 24 → "24:00". Acepta fracciones de hora. */
export const formatHour = (hour: number): string => {
  const totalMin = Math.round(hour * 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Franjas horarias que producirá el motor. La última puede exceder
 * ``serviceHoursEnd`` — igual que ``num_time_slots`` del backend (ceil).
 */
export const computeFranjas = (
  start: number,
  end: number,
  intervalMin: number,
): FranjaWindow[] => {
  const intervalHours = (intervalMin || 60) / 60;
  const totalHours = end - start;
  if (intervalHours <= 0 || totalHours <= 0) return [];
  const count = Math.max(1, Math.ceil(totalHours / intervalHours));
  return Array.from({ length: count }, (_, i) => ({
    start: start + i * intervalHours,
    end: start + (i + 1) * intervalHours,
  }));
};

/**
 * Número de "tareas" evolutivas (workers lógicos): en modo individual es
 * franjas × rutas-por-franja; en modo mapa es una por franja (un solo
 * RouteSetChromosome). Sin franjas, el backend fuerza una franja de 24 h
 * cuando hay varias rutas por franja.
 */
export const countEvolutionTasks = (
  params: {
    mode: string;
    enable_time_slots: boolean;
    service_hours_start: number;
    service_hours_end: number;
    time_slot_interval: number;
    num_routes_per_slot: number;
  },
): number => {
  const routesPerTask = Math.max(1, params.num_routes_per_slot || 1);
  const isMap = params.mode === 'map';
  if (!params.enable_time_slots) {
    // routes_per_slot>1 sin franjas → el backend activa una franja de 24 h.
    return isMap ? 1 : routesPerTask;
  }
  const franjas = Math.max(
    1,
    computeFranjas(
      params.service_hours_start,
      params.service_hours_end,
      params.time_slot_interval,
    ).length,
  );
  return isMap ? franjas : franjas * routesPerTask;
};
