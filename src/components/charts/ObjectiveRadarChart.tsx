import { useMemo } from 'react';
import { useMantineTheme } from '@mantine/core';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';
import { objectiveLabel } from './objectiveLabels';

interface ObjectiveRadarChartProps {
  /** Vector de objetivos normalizado [0,1] (mayor = mejor). */
  vector: Record<string, number>;
  labels?: Record<string, string>;
}

const ObjectiveRadarChart = ({ vector, labels = {} }: ObjectiveRadarChartProps) => {
  const theme = useMantineTheme();
  const chart = useChartTheme();
  const { axisColor, gridColor, brand, tooltipBg, tooltipBorder, tooltipShadow } = chart;

  const data = useMemo(() => {
    return Object.entries(vector)
      .filter(([, v]) => typeof v === 'number' && Number.isFinite(v))
      .map(([name, value]) => ({
        objective: labels[name] ?? objectiveLabel(name),
        value: Math.min(1, Math.max(0, value)),
        fullMark: 1,
      }));
  }, [vector, labels]);

  if (data.length < 3) return null;

  return (
    <ResponsiveContainer width="100%" height={Math.max(280, data.length * 26)}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke={gridColor} />
        <PolarAngleAxis
          dataKey="objective"
          tick={{ fontSize: 10, fill: axisColor }}
          tickLine={false}
        />
        <PolarRadiusAxis
          domain={[0, 1]}
          tick={false}
          axisLine={false}
          tickCount={4}
        />
        <Radar
          dataKey="value"
          stroke={brand}
          fill={brand}
          fillOpacity={0.25}
          strokeWidth={2}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: tooltipBg,
            border: `1px solid ${tooltipBorder}`,
            borderRadius: theme.radius.md,
            color: 'var(--mantine-color-text)',
            fontSize: 12,
            boxShadow: tooltipShadow,
          }}
          formatter={(value) => [
            typeof value === 'number' ? value.toFixed(3) : value,
            'Score normalizado',
          ]}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
};

export default ObjectiveRadarChart;
