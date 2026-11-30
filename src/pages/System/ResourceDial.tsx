import { useMemo } from 'react';
import { Box, Text } from '@mantine/core';
import type { SystemResources } from '../../services/types/system.types';

const SIZE = 148;
const STROKE = 10;
const R = (SIZE - STROKE) / 2 - 4;
const CIRC = 2 * Math.PI * R;
const CX = SIZE / 2;

const SEVERITY = [
  { max: 60, color: 'var(--brand)', label: 'óptimo' },
  { max: 85, color: '#fbbf24', label: 'alto' },
  { max: 101, color: '#f87171', label: 'crítico' },
] as const;

function severityOf(value: number) {
  return SEVERITY.find((s) => value <= s.max) ?? SEVERITY[SEVERITY.length - 1];
}

/**
 * Dial SVG animado para una métrica de recursos + sparkline de tendencia.
 * El arco usa stroke-dashoffset con transición CSS para un barrido suave
 * entre snapshots (~10s) en vez de saltos.
 */
export const ResourceDial = ({
  label,
  value,
  detail,
  history,
  pick,
}: {
  label: string;
  value: number;
  detail: string;
  history: SystemResources[];
  pick: (r: SystemResources) => number;
}) => {
  const pct = Math.max(0, Math.min(100, value));
  const sev = severityOf(pct);
  const offset = CIRC * (1 - pct / 100);

  const spark = useMemo(() => {
    const pts = history.slice(-40).map(pick);
    if (pts.length < 2) return null;
    const w = 100;
    const h = 30;
    const step = w / (pts.length - 1);
    const max = Math.max(...pts, 1);
    const min = Math.min(...pts, 0);
    const range = Math.max(max - min, 1);
    const coords = pts.map((v, i) => {
      const x = i * step;
      const y = h - 2 - ((v - min) / range) * (h - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const line = `M${coords.join(' L')}`;
    const area = `${line} L${w},${h} L0,${h} Z`;
    return { line, area, w, h };
  }, [history, pick]);

  return (
    <Box style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <Box style={{ position: 'relative', width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ display: 'block' }}>
          <circle
            cx={CX}
            cy={CX}
            r={R}
            fill="none"
            stroke="var(--mantine-color-default-border)"
            strokeWidth={STROKE}
            opacity={0.5}
          />
          <circle
            cx={CX}
            cy={CX}
            r={R}
            fill="none"
            stroke={sev.color}
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${CX} ${CX})`}
            style={{
              transition: 'stroke-dashoffset 0.9s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.6s ease',
              filter: `drop-shadow(0 0 6px ${sev.color}55)`,
            }}
          />
        </svg>
        <Box
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            fw={700}
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 30,
              lineHeight: 1,
              color: sev.color,
            }}
          >
            {Math.round(pct)}
            <Text component="span" fw={500} fz={14} c="dimmed">%</Text>
          </Text>
          <Text fz={10} c="dimmed" tt="uppercase" lts={1} mt={2}>
            {label}
          </Text>
        </Box>
      </Box>
      <Text fz={11} c="dimmed" ta="center" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {detail}
      </Text>
      <Box style={{ width: '100%', height: 34, opacity: spark ? 1 : 0.25 }}>
        {spark ? (
          <svg viewBox={`0 0 ${spark.w} ${spark.h}`} preserveAspectRatio="none" style={{ width: '100%', height: '100%', display: 'block' }}>
            <defs>
              <linearGradient id={`spark-${label}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={sev.color} stopOpacity={0.35} />
                <stop offset="100%" stopColor={sev.color} stopOpacity={0} />
              </linearGradient>
            </defs>
            <path d={spark.area} fill={`url(#spark-${label})`} />
            <path
              d={spark.line}
              fill="none"
              stroke={sev.color}
              strokeWidth={1.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        ) : (
          <Box style={{ width: '100%', height: '100%', borderRadius: 4, background: 'var(--mantine-color-default-hover)' }} />
        )}
      </Box>
    </Box>
  );
};
