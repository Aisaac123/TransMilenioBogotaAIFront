import { useMantineTheme, useComputedColorScheme } from '@mantine/core';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface FitnessEvolutionChartProps {
  data: {
    generation: number;
    fitness: number;
  }[];
}

const FitnessEvolutionChart = ({ data }: FitnessEvolutionChartProps) => {
  const theme = useMantineTheme();
  const isDark = useComputedColorScheme('light') === 'dark';
  const axisColor = isDark ? '#8f8f9a' : '#52525b';
  const gridColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';

  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
        <XAxis
          dataKey="generation"
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12 }}
          label={{ value: 'Generación', position: 'insideBottom', offset: -5, fill: axisColor }}
        />
        <YAxis
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12 }}
          label={{ value: 'Fitness', angle: -90, position: 'insideLeft', fill: axisColor }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: isDark ? '#141419' : '#ffffff',
            border: '1px solid var(--mantine-color-default-border)',
            borderRadius: theme.radius.md,
            color: 'var(--mantine-color-text)',
            fontSize: 12,
          }}
          labelStyle={{ color: 'var(--mantine-color-dimmed)' }}
        />
        <Legend wrapperStyle={{ fontSize: 12, color: 'var(--mantine-color-dimmed)' }} />
        <Line
          type="monotone"
          dataKey="fitness"
          stroke={isDark ? theme.white : theme.black}
          strokeWidth={2}
          name="Fitness"
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default FitnessEvolutionChart;
