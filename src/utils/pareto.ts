import type { ParetoSolution } from '../services/types/optimization.types';
import { slotLabel } from './format';

/** Color de los picos del frente (oro) — distinto del esmeralda del frente. */
export const PEAK_COLOR = '#f59e0b';

export interface ObjectivePeak {
  objective: string;
  value: number;
  /** Índice de la solución dentro de `solutions` que alcanza el pico. */
  solutionIndex: number;
}

/**
 * Mejor valor por objetivo considerando solo soluciones del frente de
 * Pareto; si el frente está vacío, usa todas las soluciones con vector.
 */
export const computePeaks = (
  solutions: ParetoSolution[],
  objectiveNames: string[],
): ObjectivePeak[] => {
  const front = solutions.filter((s) => s.is_pareto && s.objective_vector);
  const pool = front.length ? front : solutions.filter((s) => s.objective_vector);
  const peaks: ObjectivePeak[] = [];
  pool.forEach((s) => {
    const idx = solutions.indexOf(s);
    for (const name of objectiveNames) {
      const v = s.objective_vector?.[name];
      if (v == null) continue;
      const existing = peaks.find((p) => p.objective === name);
      if (!existing) {
        peaks.push({ objective: name, value: v, solutionIndex: idx });
      } else if (v > existing.value) {
        existing.value = v;
        existing.solutionIndex = idx;
      }
    }
  });
  return peaks.sort(
    (a, b) => objectiveNames.indexOf(a.objective) - objectiveNames.indexOf(b.objective),
  );
};

/** Etiqueta corta de una solución: `#rank · Franja N · RN`. */
export const solutionLabel = (s: ParetoSolution, idx: number): string => {
  const parts: string[] = [`#${s.rank ?? idx + 1}`];
  if (s.slot != null) parts.push(slotLabel(s.slot));
  if (s.route_index != null) parts.push(`R${s.route_index}`);
  return parts.join(' · ');
};

/** ¿La celda (solutionIndex, objective) es el pico de ese objetivo? */
export const isPeakCell = (
  peaks: ObjectivePeak[],
  objective: string,
  solutionIndex: number,
  value: number | null | undefined,
): boolean => {
  if (value == null) return false;
  const peak = peaks.find((p) => p.objective === objective);
  return (
    peak != null &&
    peak.solutionIndex === solutionIndex &&
    Math.abs(value - peak.value) < 1e-9
  );
};
