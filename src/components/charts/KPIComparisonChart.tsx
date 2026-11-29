import { useMantineTheme, useComputedColorScheme } from '@mantine/core';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface KPIComparisonChartProps {
  data: {
    name: string;
    antes: number;
    despues: number;
  }[];
}

const KPIComparisonChart = ({ data }: KPIComparisonChartProps) => {
  const theme = useMantineTheme();
  const isDark = useComputedColorScheme('light') === 'dark';
  const axisColor = isDark ? theme.colors.gray[4] : theme.colors.gray[6];
  const gridColor = isDark ? theme.colors.dark[4] : theme.colors.gray[3];

  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
        <XAxis dataKey="name" stroke={axisColor} />
        <YAxis stroke={axisColor} />
        <Tooltip
          contentStyle={{
            backgroundColor: theme.colors.dark[7],
            border: 'none',
            borderRadius: theme.radius.md,
            color: theme.white,
          }}
        />
        <Legend />
        <Bar dataKey="antes" fill={isDark ? theme.colors.gray[6] : theme.colors.gray[4]} name="Antes" />
        <Bar dataKey="despues" fill={isDark ? theme.white : theme.black} name="Después" />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default KPIComparisonChart;
