import { useMemo } from 'react';
import { useMantineTheme } from '@mantine/core';
import {
  Area,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';

interface FitnessEvolutionChartProps {
  /** Fitness de toda la población por generación (List[List[float]]). */
  populationHistory?: number[][] | null;
}

interface GenPoint {
  generation: number;
  avg: number;
  min: number;
  max: number;
}

interface FitnessEntry {
  fitness?: unknown;
}

/** Acepta floats o entradas enriquecidas {fitness: n} del formato v2. */
const toFinite = (values: unknown[]): number[] =>
  values
    .map((v) =>
      typeof v === 'number'
        ? v
        : v && typeof v === 'object' && 'fitness' in (v as FitnessEntry)
          ? (v as FitnessEntry).fitness
          : NaN,
    )
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

const FitnessEvolutionChart = ({ populationHistory }: FitnessEvolutionChartProps) => {
  const theme = useMantineTheme();
  const chart = useChartTheme();
  const { axisColor, gridColor, brand, dimmed, surface, tooltipBg, tooltipBorder, tooltipShadow } = chart;

  const data = useMemo<GenPoint[]>(() => {
    if (!populationHistory?.length) return [];
    return populationHistory.map((gen, i) => {
      const values = toFinite(Array.isArray(gen) ? gen : [gen]);
      if (!values.length) return { generation: i + 1, avg: 0, min: 0, max: 0 };
      const sum = values.reduce((a, b) => a + b, 0);
      return {
        generation: i + 1,
        avg: sum / values.length,
        min: Math.min(...values),
        max: Math.max(...values),
      };
    });
  }, [populationHistory]);

  if (!data.length) return null;

  return (
    <ResponsiveContainer width="100%" height={380}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
        <XAxis
          dataKey="generation"
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: axisColor }}
          tickMargin={8}
          label={{ value: 'Generación', position: 'insideBottom', offset: -2, fill: axisColor, fontSize: 12 }}
        />
        <YAxis
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: axisColor }}
          tickMargin={8}
          width={64}
          label={{ value: 'Fitness', angle: -90, position: 'insideLeft', fill: axisColor, fontSize: 12 }}
          domain={['auto', 'auto']}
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
          labelStyle={{ color: 'var(--mantine-color-dimmed)', fontWeight: 600 }}
          itemStyle={{ color: 'var(--mantine-color-text)' }}
          formatter={(value, name) => [
            typeof value === 'number' ? value.toFixed(4) : value,
            name === 'avg' ? 'Promedio' : name === 'min' ? 'Mínimo' : 'Máximo',
          ]}
        />
        <Legend
          wrapperStyle={{ fontSize: 12, color: chart.legendColor, paddingTop: 8 }}
          formatter={(value) => (value === 'avg' ? 'Promedio' : value === 'min' ? 'Mínimo' : 'Máximo')}
        />
        {/* Banda min→max: área hasta max, luego "borrador" hasta min con el
            color de superficie deja visible solo el rango de la población. */}
        <Area
          type="monotone"
          dataKey="max"
          stroke="none"
          fill={brand}
          fillOpacity={0.14}
          isAnimationActive={false}
          legendType="none"
          tooltipType="none"
        />
        <Area
          type="monotone"
          dataKey="min"
          stroke="none"
          fill={surface}
          isAnimationActive={false}
          legendType="none"
          tooltipType="none"
        />
        <Line
          type="monotone"
          dataKey="min"
          stroke={dimmed}
          strokeWidth={1}
          strokeDasharray="4 4"
          dot={false}
          name="min"
          legendType="none"
          tooltipType="none"
        />
        <Line
          type="monotone"
          dataKey="max"
          stroke={dimmed}
          strokeWidth={1}
          strokeDasharray="4 4"
          dot={false}
          name="max"
          legendType="none"
          tooltipType="none"
        />
        <Line
          type="monotone"
          dataKey="avg"
          stroke={brand}
          strokeWidth={2.5}
          strokeLinecap="round"
          name="avg"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0, fill: brand }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default FitnessEvolutionChart;
