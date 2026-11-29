import { useMemo } from 'react';
import { useMantineTheme } from '@mantine/core';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useChartTheme } from '../../hooks/useChartTheme';

interface FitnessWeightsChartProps {
  weights?: Record<string, number> | null;
}

const WEIGHT_LABELS: Record<string, string> = {
  efficiency: 'Eficiencia',
  equity: 'Equidad',
  coverage: 'Cobertura',
  transfers: 'Transferencias',
  travel_time_real: 'Tiempo de viaje',
  operating_cost: 'Costo operativo',
  route_directness: 'Rectitud',
  economy: 'Economía',
  speed: 'Velocidad',
  speed_max: 'Velocidad máx.',
  accessibility: 'Accesibilidad',
  population_density: 'Densidad pob.',
  redundancy: 'Redundancia',
  emissions_estimate: 'Emisiones',
};

const FitnessWeightsChart = ({ weights }: FitnessWeightsChartProps) => {
  const theme = useMantineTheme();
  const chart = useChartTheme();
  const { axisColor, gridColor, brand, dimmed, tooltipBg, tooltipBorder, tooltipShadow } = chart;

  const data = useMemo(() => {
    if (!weights) return [];
    return Object.entries(weights)
      .filter(([, v]) => typeof v === 'number' && v > 0)
      .map(([name, value]) => ({
        name: WEIGHT_LABELS[name] ?? name,
        raw: name,
        weight: value,
      }))
      .sort((a, b) => b.weight - a.weight);
  }, [weights]);

  if (!data.length) return null;

  return (
    <ResponsiveContainer width="100%" height={Math.max(220, data.length * 34)}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 4, right: 56, bottom: 4, left: 8 }}
        barCategoryGap="28%"
      >
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
        <XAxis
          type="number"
          domain={[0, (dataMax: number) => Math.max(dataMax * 1.15, 0.05)]}
          tick={{ fontSize: 11, fill: axisColor }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => v.toFixed(2)}
        />
        <YAxis
          type="category"
          dataKey="name"
          width={130}
          tick={{ fontSize: 11, fill: axisColor }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          cursor={{ fill: chart.cursorFill }}
          contentStyle={{
            backgroundColor: tooltipBg,
            border: `1px solid ${tooltipBorder}`,
            borderRadius: theme.radius.md,
            color: 'var(--mantine-color-text)',
            fontSize: 12,
            boxShadow: tooltipShadow,
          }}
          formatter={(value) => [
            typeof value === 'number' ? `${(value * 100).toFixed(1)}%` : value,
            'Peso',
          ]}
        />
        <Bar dataKey="weight" radius={[0, 6, 6, 0]} maxBarSize={18}>
          {data.map((d, i) => (
            <Cell
              key={d.raw}
              fill={i === 0 ? brand : dimmed}
              fillOpacity={i === 0 ? 1 : 0.55}
            />
          ))}
          <LabelList
            dataKey="weight"
            position="right"
            formatter={(v: unknown) =>
              typeof v === 'number' ? `${(v * 100).toFixed(1)}%` : ''
            }
            style={{ fontSize: 11, fill: axisColor, fontFamily: 'ui-monospace, monospace' }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export default FitnessWeightsChart;
