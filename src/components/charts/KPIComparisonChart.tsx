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
  const brand = isDark ? '#34d399' : '#059669';
  const beforeColor = isDark ? '#3f3a33' : '#d6d3cd';
  const tooltipBg = isDark ? '#14120e' : '#ffffff';
  const tooltipBorder = isDark ? 'rgba(242,239,232,0.1)' : 'rgba(28,25,23,0.1)';

  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }} barGap={6}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
        <XAxis
          dataKey="name"
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12 }}
          tickMargin={8}
        />
        <YAxis
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12 }}
          tickMargin={8}
          width={56}
        />
        <Tooltip
          cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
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
        <Bar dataKey="antes" fill={beforeColor} name="Antes" radius={[5, 5, 0, 0]} maxBarSize={44} />
        <Bar dataKey="despues" fill={brand} name="Después" radius={[5, 5, 0, 0]} maxBarSize={44} />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default KPIComparisonChart;
