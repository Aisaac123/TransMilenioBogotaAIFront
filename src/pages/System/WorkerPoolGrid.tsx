import { Box, Group, Text, Tooltip } from '@mantine/core';
import type { SystemPool } from '../../services/types/system.types';

const CELL = 14;
const GAP = 4;

/**
 * Grid de slots del pool de workers: cada celda es un worker del pool.
 * Las celdas con lease activo se pintan con acento y muestran el owner
 * en tooltip; el resto permanece como "libre".
 */
export const WorkerPoolGrid = ({ pool }: { pool: SystemPool }) => {
  const leasedSlots = new Set(
    pool.leases.map((l) => l.slot).filter((s): s is number => s !== null)
  );
  const occupancy = pool.total > 0 ? Math.round((pool.held / pool.total) * 100) : 0;

  return (
    <Box>
      <Group justify="space-between" mb={10}>
        <Group gap={6}>
          <Box style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--brand)', boxShadow: '0 0 6px var(--brand-glow)' }} />
          <Text fz={11} c="dimmed">en uso</Text>
          <Box
            ml={8}
            style={{
              width: 8,
              height: 8,
              borderRadius: 2,
              background: 'color-mix(in srgb, var(--mantine-color-dimmed) 18%, transparent)',
              border: '1px solid color-mix(in srgb, var(--mantine-color-dimmed) 40%, transparent)',
            }}
          />
          <Text fz={11} c="dimmed">libre</Text>
        </Group>
        <Text fz={11} c="dimmed" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {pool.held}/{pool.total} ocupados · {occupancy}%
        </Text>
      </Group>
      <Box
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(auto-fill, ${CELL}px)`,
          gap: GAP,
          justifyContent: 'start',
        }}
      >
        {Array.from({ length: pool.total }, (_, i) => {
          const lease = pool.leases.find((l) => l.slot === i);
          const held = leasedSlots.has(i);
          const cell = (
            <Box
              key={i}
              style={{
                width: CELL,
                height: CELL,
                borderRadius: 3,
                transition: 'background 0.5s ease, box-shadow 0.5s ease',
                ...(held
                  ? {
                      background: 'var(--brand)',
                      boxShadow: '0 0 8px var(--brand-glow), inset 0 0 0 1px rgba(255,255,255,0.15)',
                    }
                  : {
                      // Libre: relleno gris cálido visible sobre el fondo
                      // casi negro — el transparent+border anterior casi no
                      // se distinguía de la tarjeta.
                      background: 'color-mix(in srgb, var(--mantine-color-dimmed) 16%, transparent)',
                      border: '1px solid color-mix(in srgb, var(--mantine-color-dimmed) 38%, transparent)',
                    }),
              }}
            />
          );
          return lease ? (
            <Tooltip
              key={i}
              label={`Worker ${i} · ${lease.owner || 'sistema'}${lease.age_seconds != null ? ` · ${Math.round(lease.age_seconds)}s` : ''}`}
              withArrow
            >
              {cell}
            </Tooltip>
          ) : (
            cell
          );
        })}
      </Box>
    </Box>
  );
};
