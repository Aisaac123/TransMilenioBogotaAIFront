import type { DashboardKPIs as DashboardKPIsData } from '../../services/types/dashboard.types';

interface DashboardKPIsProps {
  kpis: DashboardKPIsData;
}

interface KPICardProps {
  title: string;
  value: string | number;
  trend?: number;
  trendLabel?: string;
  icon?: React.ReactNode;
}

const KPICard = ({ title, value, trend, trendLabel, icon }: KPICardProps) => {
  const trendColor = trend && trend > 0 ? 'green' : trend && trend < 0 ? 'red' : 'gray';
  const trendSign = trend && trend > 0 ? '↑' : trend && trend < 0 ? '↓' : '';

  return (
    <div
      style={{
        backgroundColor: 'var(--mantine-color-body)',
        border: '1px solid var(--mantine-color-default-border)',
        borderRadius: 'var(--mantine-radius-md)',
        padding: 'var(--mantine-spacing-lg)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--mantine-spacing-sm)' }}>
        <div>
          <div style={{ fontSize: 'var(--mantine-font-size-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--mantine-color-dimmed)', marginBottom: 4 }}>
            {title}
          </div>
          <div style={{ fontSize: 'var(--mantine-font-size-2xl)', fontWeight: 700 }}>{value}</div>
        </div>
        {icon}
      </div>
      {trend !== undefined && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ color: `var(--mantine-color-${trendColor}-6)`, fontWeight: 600, fontSize: 'var(--mantine-font-size-sm)' }}>
            {trendSign} {Math.abs(trend)}%
          </span>
          <span style={{ fontSize: 'var(--mantine-font-size-xs)', color: 'var(--mantine-color-dimmed)' }}>
            {trendLabel || 'vs anterior'}
          </span>
        </div>
      )}
    </div>
  );
};

const DashboardKPIs = ({ kpis }: DashboardKPIsProps) => {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 'var(--mantine-spacing-md)',
      }}
    >
      <KPICard title="Total Ejecuciones" value={kpis.total_executions.toLocaleString()} />
      <KPICard title="Ejecuciones Completadas" value={kpis.completed_executions.toLocaleString()} />
      <KPICard title="Ejecuciones Fallidas" value={kpis.failed_executions.toLocaleString()} />
      <KPICard title="Duración Promedio" value={`${kpis.avg_duration_seconds.toFixed(0)}s`} />
      <KPICard title="Mejor Fitness Histórico" value={kpis.best_fitness_all_time.toFixed(4)} />
    </div>
  );
};

export default DashboardKPIs;
