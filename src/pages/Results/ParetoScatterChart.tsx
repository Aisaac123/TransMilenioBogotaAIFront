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
import { PEAK_COLOR } from '../../utils/pareto';

export interface ParetoScatterPoint {
  x: number;
  y: number;
  rank: number;
  topsis: number;
  idx: number;
  isPareto: boolean;
  isPeak: boolean;
  stops: number;
}

interface ParetoScatterChartProps {
  scatterData: ParetoScatterPoint[];
  xKey: string;
  yKey: string;
  onPointClick: (idx: number) => void;
}

/** Scatter 2-D de objetivos con color por dominancia y estrellas en picos. */
const ParetoScatterChart = ({ scatterData, xKey, yKey, onPointClick }: ParetoScatterChartProps) => {
  const theme = useMantineTheme();
  const chart = useChartTheme();

  const handleClick = (point: unknown) => {
    const idx = (point as { payload?: { idx?: number } })?.payload?.idx;
    if (idx != null) onPointClick(idx);
  };

  return (
    <div style={{ cursor: 'pointer' }}>
      <ResponsiveContainer width="100%" height={400}>
        <ScatterChart margin={{ top: 12, right: 24, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
          <XAxis
            type="number" dataKey="x" name={objectiveLabel(xKey)}
            domain={[0, 1]} tickFormatter={(v) => v.toFixed(2)}
            stroke={chart.axisColor} tickLine={false} axisLine={false}
            tick={{ fontSize: 11, fill: chart.axisColor }} tickMargin={8}
          />
          <YAxis
            type="number" dataKey="y" name={objectiveLabel(yKey)}
            domain={[0, 1]} tickFormatter={(v) => v.toFixed(2)}
            stroke={chart.axisColor} tickLine={false} axisLine={false}
            tick={{ fontSize: 11, fill: chart.axisColor }} tickMargin={8}
            width={56}
            label={{
              value: objectiveLabel(yKey), angle: -90, position: 'insideLeft',
              fill: chart.axisColor, fontSize: 11, offset: 18,
            }}
          />
          <ZAxis range={[40, 40]} />
          <Tooltip
            cursor={{ stroke: chart.axisColor, strokeDasharray: '3 3', strokeOpacity: 0.4 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload as ParetoScatterPoint;
              return (
                <div
                  style={{
                    backgroundColor: chart.tooltipBg,
                    border: `1px solid ${chart.tooltipBorder}`,
                    borderRadius: theme.radius.md,
                    padding: '10px 12px',
                    fontSize: 12,
                    boxShadow: chart.tooltipShadow,
                    color: 'var(--mantine-color-text)',
                    minWidth: 170,
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: d.isPareto ? chart.brand : chart.dimmed,
                        display: 'inline-block',
                      }}
                    />
                    {d.isPareto ? 'No dominada' : 'Dominada'} · rank #{d.rank}
                    {d.isPeak && <span style={{ color: PEAK_COLOR }}> · ★ pico</span>}
                  </div>
                  <div style={{ color: 'var(--mantine-color-dimmed)', display: 'grid', gap: 3 }}>
                    <span>{objectiveLabel(xKey)}: <b style={{ color: 'var(--mantine-color-text)' }}>{d.x.toFixed(3)}</b></span>
                    <span>{objectiveLabel(yKey)}: <b style={{ color: 'var(--mantine-color-text)' }}>{d.y.toFixed(3)}</b></span>
                    <span>TOPSIS: <b style={{ color: 'var(--mantine-color-text)' }}>{d.topsis.toFixed(3)}</b></span>
                    <span>Paradas: <b style={{ color: 'var(--mantine-color-text)' }}>{d.stops}</b></span>
                  </div>
                </div>
              );
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, color: chart.legendColor, paddingTop: 10 }}
            iconType="circle"
            iconSize={8}
          />
          <Scatter
            name="No dominadas"
            data={scatterData.filter((d) => d.isPareto && !d.isPeak)}
            fill={chart.brand}
            fillOpacity={0.9}
            stroke={chart.isDark ? '#0b0907' : '#ffffff'}
            strokeWidth={1.5}
            onClick={handleClick}
          />
          <Scatter
            name="Dominadas"
            data={scatterData.filter((d) => !d.isPareto && !d.isPeak)}
            fill={chart.dimmed}
            fillOpacity={0.55}
            stroke={chart.isDark ? '#0b0907' : '#ffffff'}
            strokeWidth={1}
            onClick={handleClick}
          />
          <Scatter
            name="Picos del frente"
            data={scatterData.filter((d) => d.isPeak)}
            fill={PEAK_COLOR}
            fillOpacity={1}
            shape="star"
            stroke={chart.isDark ? '#0b0907' : '#ffffff'}
            strokeWidth={1}
            onClick={handleClick}
          />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ParetoScatterChart;
