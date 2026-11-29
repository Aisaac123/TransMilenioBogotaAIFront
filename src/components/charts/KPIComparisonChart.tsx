import { useMantineTheme } from '@mantine/core';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';

interface KPIComparisonChartProps {
  data: {
    name: string;
    antes: number;
    despues: number;
  }[];
}

const KPIComparisonChart = ({ data }: KPIComparisonChartProps) => {
  const theme = useMantineTheme();
  const chart = useChartTheme();
  const { axisColor, gridColor, brand, dimmed, cursorFill, tooltipBg, tooltipBorder, tooltipShadow } = chart;
  const beforeColor = dimmed;

  return (
    <ResponsiveContainer width="100%" height={400}>
      <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }} barGap={6}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
        <XAxis
          dataKey="name"
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: axisColor }}
          tickMargin={8}
        />
        <YAxis
          stroke={axisColor}
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 12, fill: axisColor }}
          tickMargin={8}
          width={56}
        />
        <Tooltip
          cursor={{ fill: cursorFill }}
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
        />
        <Legend wrapperStyle={{ fontSize: 12, color: chart.legendColor, paddingTop: 8 }} />
        <Bar dataKey="antes" fill={beforeColor} name="Antes" radius={[5, 5, 0, 0]} maxBarSize={44} />
        <Bar dataKey="despues" fill={brand} name="Después" radius={[5, 5, 0, 0]} maxBarSize={44} />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default KPIComparisonChart;
