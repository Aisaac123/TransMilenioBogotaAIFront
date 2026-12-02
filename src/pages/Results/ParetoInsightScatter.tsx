import {
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { useMantineTheme } from '@mantine/core';
import { useChartTheme } from '../../hooks/useChartTheme';
import { objectiveLabel } from '../../components/charts/objectiveLabels';
import { PEAK_COLOR, solutionLabel } from '../../utils/pareto';
import type { ParetoSolution } from '../../services/types/optimization.types';

export interface InsightScatterPoint {
  x: number;
  y: number;
  rank: number;
  topsis: number;
  idx: number;
  isPareto: boolean;
  isPeak: boolean;
}

interface ParetoInsightScatterProps {
  scatterData: InsightScatterPoint[];
  solutions: ParetoSolution[];
  xKey: string;
  yKey: string;
}

/** Scatter compacto del frente con picos destacados y tooltip con etiqueta. */
const ParetoInsightScatter = ({ scatterData, solutions, xKey, yKey }: ParetoInsightScatterProps) => {
  const theme = useMantineTheme();
  const chart = useChartTheme();

  return (
    <ResponsiveContainer width="100%" height={280}>
      <ScatterChart margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
        <XAxis
          type="number" dataKey="x" name={objectiveLabel(xKey)}
          domain={[0, 1]} tickFormatter={(v) => v.toFixed(2)}
          stroke={chart.axisColor} tickLine={false} axisLine={false}
          tick={{ fontSize: 10, fill: chart.axisColor }} tickMargin={6}
        />
        <YAxis
          type="number" dataKey="y" name={objectiveLabel(yKey)}
          domain={[0, 1]} tickFormatter={(v) => v.toFixed(2)}
          stroke={chart.axisColor} tickLine={false} axisLine={false}
          tick={{ fontSize: 10, fill: chart.axisColor }} tickMargin={6}
          width={44}
        />
        <ZAxis range={[36, 36]} />
        <Tooltip
          cursor={{ stroke: chart.axisColor, strokeDasharray: '3 3', strokeOpacity: 0.4 }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload as InsightScatterPoint;
            const sol = solutions[d.idx];
            return (
              <div
                style={{
                  backgroundColor: chart.tooltipBg,
                  border: `1px solid ${chart.tooltipBorder}`,
                  borderRadius: theme.radius.md,
                  padding: '8px 10px',
                  fontSize: 12,
                  boxShadow: chart.tooltipShadow,
                  color: 'var(--mantine-color-text)',
                  minWidth: 160,
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: d.isPareto ? chart.brand : chart.dimmed,
                      display: 'inline-block',
                    }}
                  />
                  {d.isPareto ? 'No dominada' : 'Dominada'} · rank #{d.rank}
                  {sol && <span style={{ color: 'var(--mantine-color-dimmed)', fontWeight: 500 }}>· {solutionLabel(sol, d.idx)}</span>}
                </div>
                <div style={{ color: 'var(--mantine-color-dimmed)' }}>
                  {objectiveLabel(xKey)}: <b>{d.x.toFixed(3)}</b> · {objectiveLabel(yKey)}: <b>{d.y.toFixed(3)}</b>
                  {d.topsis > 0 && <> · TOPSIS <b>{d.topsis.toFixed(3)}</b></>}
                </div>
              </div>
            );
          }}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: chart.legendColor, paddingTop: 6 }} iconType="circle" iconSize={8} />
        <Scatter name="Dominadas" data={scatterData.filter((d) => !d.isPareto)} fill={chart.dimmed} fillOpacity={0.45} stroke={chart.isDark ? '#0b0907' : '#ffffff'} strokeWidth={1} />
        <Scatter name="No dominadas" data={scatterData.filter((d) => d.isPareto && !d.isPeak)} fill={chart.brand} fillOpacity={0.9} stroke={chart.isDark ? '#0b0907' : '#ffffff'} strokeWidth={1.5} />
        <Scatter
          name="Picos del frente"
          data={scatterData.filter((d) => d.isPeak)}
          fill={PEAK_COLOR}
          fillOpacity={1}
          shape="star"
          stroke={chart.isDark ? '#0b0907' : '#ffffff'}
          strokeWidth={1}
        />
      </ScatterChart>
    </ResponsiveContainer>
  );
};

export default ParetoInsightScatter;
