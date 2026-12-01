import { useMemo } from 'react';
import { Card, Text } from '@mantine/core';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import type { DashboardExecution } from '../../services/types/dashboard.types';
import { useChartTheme } from '../../hooks/useChartTheme';
import SectionHeader from '../../components/ui/SectionHeader';
import EmptyState from '../../components/ui/EmptyState';

interface FitnessTrendProps {
  executions: DashboardExecution[];
}

const FitnessTrend = ({ executions }: FitnessTrendProps) => {
  const chart = useChartTheme();

  const points = useMemo(() => {
    return executions
      .filter((e) => e.best_fitness != null && e.status === 'completed')
      .slice()
      .reverse()
      .map((e) => ({
        t: new Date(e.timestamp).toLocaleString('es-CO', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        fitness: e.best_fitness as number,
        id: e.execution_id.slice(0, 8),
      }));
  }, [executions]);

  return (
    <Card withBorder padding="lg" radius="lg">
      <SectionHeader
        title="Evolución del Mejor Fitness"
        description="Mejor fitness por ejecución completada, en orden cronológico"
        icon={<TrendingUp size={18} />}
      />
      {points.length < 2 ? (
        <EmptyState
          icon={<TrendingUp size={22} />}
          title="Datos insuficientes"
          description="Se necesitan al menos 2 ejecuciones completadas para trazar la tendencia."
        />
      ) : (
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
            <defs>
              <linearGradient id="fitnessFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={chart.brand} stopOpacity={0.35} />
                <stop offset="100%" stopColor={chart.brand} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={chart.gridColor} vertical={false} />
            <XAxis
              dataKey="t"
              tick={{ fontSize: 10, fill: chart.axisColor }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={40}
            />
            <YAxis
              tick={{ fontSize: 10, fill: chart.axisColor }}
              tickLine={false}
              axisLine={false}
              domain={['auto', 'auto']}
              tickFormatter={(v: number) => v.toFixed(2)}
              width={52}
            />
            <Tooltip
              cursor={{ stroke: chart.axisColor, strokeDasharray: '3 3', strokeOpacity: 0.4 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload as (typeof points)[number];
                return (
                  <div
                    style={{
                      backgroundColor: chart.tooltipBg,
                      border: `1px solid ${chart.tooltipBorder}`,
                      borderRadius: 10,
                      padding: '10px 12px',
                      fontSize: 12,
                      boxShadow: chart.tooltipShadow,
                      color: 'var(--mantine-color-text)',
                    }}
                  >
                    <Text size="xs" c="dimmed">{label}</Text>
                    <Text size="sm" fw={700} ff="monospace" c="brand">
                      fitness {d.fitness.toFixed(4)}
                    </Text>
                    <Text size="xs" c="dimmed" ff="monospace">{d.id}</Text>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="fitness"
              stroke={chart.brand}
              strokeWidth={2}
              fill="url(#fitnessFill)"
              dot={{ r: 3, fill: chart.brand, strokeWidth: 0 }}
              activeDot={{ r: 5, fill: chart.brand, stroke: chart.tooltipBg, strokeWidth: 2 }}
              name="Mejor fitness"
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
};

export default FitnessTrend;
