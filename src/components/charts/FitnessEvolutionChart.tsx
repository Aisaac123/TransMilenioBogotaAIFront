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
  const axisColor = isDark ? theme.colors.gray[4] : theme.colors.gray[6];
  const gridColor = isDark ? theme.colors.dark[4] : theme.colors.gray[3];

  return (
    <ResponsiveContainer width="100%" height={400}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
        <XAxis dataKey="generation" stroke={axisColor} label={{ value: 'Generación', position: 'insideBottom', offset: -5, fill: axisColor }} />
        <YAxis stroke={axisColor} label={{ value: 'Fitness', angle: -90, position: 'insideLeft', fill: axisColor }} />
        <Tooltip
          contentStyle={{
            backgroundColor: theme.colors.dark[7],
            border: 'none',
            borderRadius: theme.radius.md,
            color: theme.white,
          }}
        />
        <Legend />
        <Line type="monotone" dataKey="fitness" stroke={isDark ? theme.white : theme.black} strokeWidth={2} name="Fitness" dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default FitnessEvolutionChart;
