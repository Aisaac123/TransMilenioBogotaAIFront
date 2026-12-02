import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Group, Text, Tooltip } from '@mantine/core';
import type { SystemPool } from '../../services/types/system.types';

const CELL = 14;
const GAP = 4;
/** Duración de las animaciones de transición (ms). */
const FX_MS = 650;

interface CellFx {
  occupied: Set<number>;
  released: Set<number>;
}

const EMPTY_FX: CellFx = { occupied: new Set(), released: new Set() };

/**
 * Grid de slots del pool de workers: cada celda es un worker del pool.
 * Las celdas con lease activo se pintan con acento y muestran el owner
 * en tooltip; el resto permanece como "libre".
 *
 * Cuando un slot pasa de libre→ocupado (o al revés) la celda dispara una
 * animación de pulso — el cambio llega por el push rápido de /ws/system
 * (~0.5s) y se ve casi instantáneo.
 */
export const WorkerPoolGrid = ({ pool }: { pool: SystemPool }) => {
  const leasedSlots = useMemo(
    () =>
      new Set(
        pool.leases.map((l) => l.slot).filter((s): s is number => s !== null)
      ),
    [pool.leases]
  );
  const occupancy = pool.total > 0 ? Math.round((pool.held / pool.total) * 100) : 0;
  const occupancyPct = pool.total > 0 ? (pool.held / pool.total) * 100 : 0;

  // Transiciones detectadas entre snapshots: slots que se ocuparon/liberaron
  // en el último cambio del pool (los pushes rápidos llegan ~0.5s).
  const [fx, setFx] = useState<CellFx>(EMPTY_FX);
  const prevSlotsRef = useRef<Set<number> | null>(null);

  useEffect(() => {
    const prev = prevSlotsRef.current;
    prevSlotsRef.current = leasedSlots;
    if (!prev) return; // primer render: todo se pinta sin animación
    const occupied = [...leasedSlots].filter((s) => !prev.has(s));
    const released = [...prev].filter((s) => !leasedSlots.has(s));
    if (occupied.length === 0 && released.length === 0) return;
    setFx({ occupied: new Set(occupied), released: new Set(released) });
    const timer = setTimeout(() => setFx(EMPTY_FX), FX_MS);
    return () => clearTimeout(timer);
  }, [leasedSlots]);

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

      {/* Barra de ocupación: el ancho transiciona suave al ritmo de los
          cambios de leases (push ~0.5s). */}
      <Box
        mb={10}
        style={{
          height: 4,
          borderRadius: 2,
          background: 'color-mix(in srgb, var(--mantine-color-dimmed) 14%, transparent)',
          overflow: 'hidden',
        }}
      >
        <Box
          style={{
            height: '100%',
            width: `${occupancyPct}%`,
            borderRadius: 2,
            background: 'linear-gradient(90deg, var(--brand), var(--brand-glow, var(--brand)))',
            boxShadow: '0 0 8px var(--brand-glow)',
            transition: 'width 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </Box>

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
          const anim = fx.occupied.has(i)
            ? 'worker-cell-in 0.6s cubic-bezier(0.22, 1, 0.36, 1)'
            : fx.released.has(i)
              ? 'worker-cell-out 0.55s ease'
              : undefined;
          const cell = (
            <Box
              key={i}
              style={{
                width: CELL,
                height: CELL,
                borderRadius: 3,
                transition: 'background 0.5s ease, box-shadow 0.5s ease',
                ...(anim ? { animation: anim } : {}),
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
