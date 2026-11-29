import { useMantineTheme, useComputedColorScheme } from '@mantine/core';
import { Area, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useId } from 'react';

interface FitnessEvolutionChartProps {
  data: {
    generation: number;
    fitness: number;
  }[];
}

const FitnessEvolutionChart = ({ data }: FitnessEvolutionChartProps) => {
  const theme = useMantineTheme();
  const isDark = useComputedColorScheme('light') === 'dark';
  const gradientId = useId();
  const axisColor = isDark ? '#8f8f9a' : '#52525b';
  const gridColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';
  const brand = isDark ? '#34d399' : '#059669';
  const tooltipBg = isDark ? '#14120e' : '#ffffff';
  const tooltipBorder = isDark ? 'rgba(242,239,232,0.1)' : 'rgba(28,25,23,0.1)';

  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={brand} stopOpacity={0.28} />
            <stop offset="100%" stopColor={brand} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
        <XAxis
          dataKey="generation"
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12 }}
          tickMargin={8}
          label={{ value: 'Generación', position: 'insideBottom', offset: -2, fill: axisColor, fontSize: 12 }}
        />
        <YAxis
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12 }}
          tickMargin={8}
          width={64}
          label={{ value: 'Fitness', angle: -90, position: 'insideLeft', fill: axisColor, fontSize: 12 }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: tooltipBg,
            border: `1px solid ${tooltipBorder}`,
            borderRadius: theme.radius.md,
            color: 'var(--mantine-color-text)',
            fontSize: 12,
            boxShadow: isDark ? '0 16px 48px -16px rgba(0,0,0,0.7)' : '0 14px 34px -20px rgba(24,22,18,0.2)',
          }}
          labelStyle={{ color: 'var(--mantine-color-dimmed)', fontWeight: 600 }}
          itemStyle={{ color: 'var(--mantine-color-text)' }}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: 'var(--mantine-color-dimmed)', paddingTop: 8 }} />
        <Area
          type="monotone"
          dataKey="fitness"
          stroke="none"
          fill={`url(#${gradientId})`}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="fitness"
          stroke={brand}
          strokeWidth={2.5}
          strokeLinecap="round"
          name="Fitness"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0, fill: brand }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default FitnessEvolutionChart;
