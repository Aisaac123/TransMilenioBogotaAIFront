import { Activity, CheckCircle2, Timer, TrendingUp, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card, Group, Text, ThemeIcon } from '@mantine/core';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { DashboardKPIs as DashboardKPIsData } from '../../services/types/dashboard.types';

interface DashboardKPIsProps {
  kpis?: DashboardKPIsData;
}

interface KPICardProps {
  title: string;
  value: string | number;
  trend?: number;
  trendLabel?: string;
  icon?: ReactNode;
}

const KPICard = ({ title, value, trend, trendLabel, icon }: KPICardProps) => {
  const isPositive = trend !== undefined && trend > 0;
  const isNegative = trend !== undefined && trend < 0;
  const TrendIcon = isPositive ? ArrowUpRight : isNegative ? ArrowDownRight : Minus;

  return (
    <Card
      withBorder
      padding="lg"
      radius="lg"
      style={{
        transition: 'transform 150ms ease, border-color 150ms ease, box-shadow 150ms ease',
      }}
      className="kpi-card"
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" mb="lg">
        <Text
          size="xs"
          c="dimmed"
          tt="uppercase"
          fw={700}
          style={{ letterSpacing: '0.08em' }}
        >
          {title}
        </Text>
        {icon && (
          <ThemeIcon
            variant="default"
            radius="md"
            size="md"
            className="icon-tile-accent"
          >
            {icon}
          </ThemeIcon>
        )}
      </Group>
      <Text className="stat-value" style={{ fontSize: '2rem', lineHeight: 1 }}>
        {value}
      </Text>
      {trend !== undefined && (
        <Group gap={6} mt="sm">
          <ThemeIcon
            size="xs"
            radius="xl"
            variant="light"
            color={isPositive ? 'green' : isNegative ? 'red' : 'gray'}
          >
            <TrendIcon size={11} />
          </ThemeIcon>
          <Text size="xs" c="dimmed">
            <Text span fw={600} c={isPositive ? 'green.4' : isNegative ? 'red.4' : 'dimmed'}>
              {isPositive ? '+' : ''}
              {trend}%
            </Text>{' '}
            {trendLabel || 'vs anterior'}
          </Text>
        </Group>
      )}
    </Card>
  );
};

const DashboardKPIs = ({ kpis }: DashboardKPIsProps) => {
  const safe = kpis ?? ({} as DashboardKPIsData);
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
        gap: 'var(--mantine-spacing-md)',
      }}
    >
      <KPICard title="Total Ejecuciones" value={(safe.total_executions ?? 0).toLocaleString()} icon={<Activity size={16} />} />
      <KPICard title="Completadas" value={(safe.completed_executions ?? 0).toLocaleString()} icon={<CheckCircle2 size={16} />} />
      <KPICard title="Fallidas" value={(safe.failed_executions ?? 0).toLocaleString()} icon={<XCircle size={16} />} />
      <KPICard title="Duración Promedio" value={`${(safe.avg_duration_seconds ?? 0).toFixed(0)}s`} icon={<Timer size={16} />} />
      <KPICard
        title="Mejor Fitness"
        value={safe.best_fitness_all_time != null ? safe.best_fitness_all_time.toFixed(4) : '—'}
        icon={<TrendingUp size={16} />}
      />
    </div>
  );
};

export default DashboardKPIs;
