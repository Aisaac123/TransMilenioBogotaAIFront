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
  const axisColor = isDark ? '#8f8f9a' : '#52525b';
  const gridColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';

  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
        <XAxis
          dataKey="name"
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12 }}
        />
        <YAxis
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12 }}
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
        <Bar dataKey="antes" fill={isDark ? '#3f3f46' : '#d4d4d8'} name="Antes" radius={[4, 4, 0, 0]} />
        <Bar dataKey="despues" fill={isDark ? theme.white : theme.black} name="Después" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default KPIComparisonChart;
