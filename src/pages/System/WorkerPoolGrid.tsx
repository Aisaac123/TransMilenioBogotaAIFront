import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Group, Text, Tooltip } from '@mantine/core';
import type { SystemPool } from '../../services/types/system.types';

const CELL = 14;
const GAP = 4;
/** Duración de las animaciones de transición (ms). */
const FX_MS = 700;
/** Retardo máximo de la cascada cuando cambian muchas celdas a la vez. */
const MAX_STAGGER_MS = 260;

interface CellFx {
  occupied: Map<number, number>;
  released: Map<number, number>;
}

const EMPTY_FX: CellFx = { occupied: new Map(), released: new Map() };

/**
 * Grid de slots del pool de workers: cada celda es un worker del pool.
 * Las celdas con lease activo se pintan con acento y muestran el owner
 * en tooltip; el resto permanece como "libre".
 *
 * Cuando un slot pasa de libre→ocupado (o al revés) la celda dispara una
 * animación con retardo escalonado (cascada) — el cambio llega por el
 * push rápido de /ws/system (~0.5s) y se ve casi instantáneo.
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
  // en el último cambio del pool, con su retardo de cascada por índice.
  const [fx, setFx] = useState<CellFx>(EMPTY_FX);
  const prevSlotsRef = useRef<Set<number> | null>(null);

  useEffect(() => {
    const prev = prevSlotsRef.current;
    prevSlotsRef.current = leasedSlots;
    if (!prev) return; // primer render: todo se pinta sin animación
    const occupiedIdx = [...leasedSlots].filter((s) => !prev.has(s));
    const releasedIdx = [...prev].filter((s) => !leasedSlots.has(s));
    if (occupiedIdx.length === 0 && releasedIdx.length === 0) return;

    // Cascada: el retardo crece con la posición de la celda en el grid,
    // acotado para que una oleada grande no se sienta lenta.
    const stagger = (idx: number, count: number) =>
      count <= 1 ? 0 : Math.round((idx / Math.max(count - 1, 1)) * MAX_STAGGER_MS);
    const occupied = new Map(
      occupiedIdx.map((s, k) => [s, stagger(k, occupiedIdx.length)])
    );
    const released = new Map(
      releasedIdx.map((s, k) => [s, stagger(k, releasedIdx.length)])
    );

    setFx({ occupied, released });
    const timer = setTimeout(() => setFx(EMPTY_FX), FX_MS + MAX_STAGGER_MS + 100);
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
        {/* key en el valor: al cambiar held/total el texto re-monta y el
            pop de CSS se re-dispara (los contadores "rebotan"). */}
        <Text
          fz={11}
          c="dimmed"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          <Box
            component="span"
            key={`${pool.held}-${pool.total}`}
            style={{ display: 'inline-block', animation: 'stat-pop 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }}
          >
            {pool.held}/{pool.total} ocupados · {occupancy}%
          </Box>
        </Text>
      </Group>

      {/* Barra de ocupación: ancho animado + brillo que cruza el relleno. */}
      <Box
        mb={10}
        style={{
          height: 5,
          borderRadius: 3,
          background: 'color-mix(in srgb, var(--mantine-color-dimmed) 14%, transparent)',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        <Box
          style={{
            position: 'relative',
            height: '100%',
            width: `${occupancyPct}%`,
            borderRadius: 3,
            background: 'linear-gradient(90deg, var(--brand), var(--brand-glow, var(--brand)))',
            boxShadow: '0 0 10px var(--brand-glow)',
            transition: 'width 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
            overflow: 'hidden',
          }}
        >
          <Box
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              width: '34%',
              background:
                'linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)',
              animation: 'pool-bar-shimmer 2.2s ease-in-out infinite',
              pointerEvents: 'none',
            }}
          />
        </Box>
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
          const inDelay = fx.occupied.get(i);
          const outDelay = fx.released.get(i);
          const anim =
            inDelay !== undefined
              ? `worker-cell-in 0.65s cubic-bezier(0.34, 1.4, 0.64, 1) ${inDelay}ms both`
              : outDelay !== undefined
                ? // Sin fill: la celda ya está "libre" en espera; la
                  // animación es solo el apagado (flash + encogimiento).
                  `worker-cell-out 0.55s ease ${outDelay}ms`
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
