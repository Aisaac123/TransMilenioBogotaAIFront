import { Badge, Group, Progress, SimpleGrid, Text } from '@mantine/core';
import { Crown, Sparkles } from 'lucide-react';
import { objectiveLabel } from '../../components/charts/objectiveLabels';
import { PEAK_COLOR, solutionLabel, type ObjectivePeak } from '../../utils/pareto';
import type { ParetoSolution } from '../../services/types/optimization.types';

/** Potencial de mejora → lectura intuitiva para el admin. */
const potentialMeta = (v?: number | null) => {
  if (v == null) return null;
  if (v < 1.4) {
    return { label: 'Frente compacto', hint: 'Pocas probabilidades de encontrar una solución intermedia mejor.', color: 'green', pct: 25 };
  }
  if (v < 2.0) {
    return { label: 'Brechas moderadas', hint: 'Hay regiones del espacio de objetivos poco exploradas.', color: 'yellow', pct: 60 };
  }
  return { label: 'Amplio espacio por explorar', hint: 'Es probable que existan soluciones intermedias mejores no encontradas.', color: 'red', pct: 90 };
};

interface ParetoPeaksAndPotentialProps {
  peaks: ObjectivePeak[];
  solutions: ParetoSolution[];
  improvementPotential?: number | null;
  onSelect: (idx: number) => void;
}

/** Grilla de picos por criterio + gauge de brecha del frente. */
const ParetoPeaksAndPotential = ({
  peaks,
  solutions,
  improvementPotential,
  onSelect,
}: ParetoPeaksAndPotentialProps) => {
  const potential = potentialMeta(improvementPotential);

  return (
    <>
      {peaks.length > 0 && (
        <div>
          <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb="xs" style={{ letterSpacing: '0.08em' }}>
            Picos del frente — mejor valor por criterio
          </Text>
          <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} spacing="sm">
            {peaks.map((p) => {
              const sol = solutions[p.solutionIndex];
              return (
                <div
                  key={p.objective}
                  className="spec-tile"
                  style={{
                    cursor: sol ? 'pointer' : 'default',
                    borderColor: 'color-mix(in srgb, var(--mantine-color-yellow-6) 45%, transparent)',
                  }}
                  onClick={() => sol && onSelect(p.solutionIndex)}
                >
                  <Group gap={6} wrap="nowrap" mb={4}>
                    <Crown size={14} color={PEAK_COLOR} />
                    <Text size="xs" fw={700} c="dimmed" tt="uppercase" style={{ letterSpacing: '0.04em' }}>
                      {objectiveLabel(p.objective)}
                    </Text>
                  </Group>
                  <Text size="xl" fw={800} ff="monospace" style={{ color: PEAK_COLOR, lineHeight: 1.1 }}>
                    {p.value.toFixed(2)}
                  </Text>
                  <div className="fitness-meter" style={{ marginTop: 6 }}>
                    <span style={{ width: `${Math.min(100, Math.max(0, p.value * 100))}%`, background: PEAK_COLOR }} />
                  </div>
                  <Text size="xs" c="dimmed" mt={2} truncate>
                    {sol ? solutionLabel(sol, p.solutionIndex) : `#${p.solutionIndex}`}
                  </Text>
                </div>
              );
            })}
          </SimpleGrid>
        </div>
      )}

      {potential && (
        <div
          className="spec-tile"
          style={{
            borderColor: 'var(--brand-border)',
            background: 'var(--brand-soft)',
          }}
        >
          <Group justify="space-between" wrap="wrap" mb={6}>
            <Group gap="xs">
              <Sparkles size={16} color="var(--brand)" />
              <Text size="sm" fw={700}>Brecha del frente de Pareto</Text>
            </Group>
            <Badge size="lg" variant="light" color={potential.color} radius="sm">
              {potential.label}
            </Badge>
          </Group>
          <Progress
            value={potential.pct}
            size="lg"
            radius="xl"
            color={potential.color}
          />
          <Text size="xs" c="dimmed" mt={6}>
            {potential.hint} Mide qué tan "huecos" quedan entre soluciones vecinas del frente
            (distancia: {improvementPotential?.toFixed(2)}× la media — menor es mejor).
          </Text>
        </div>
      )}
    </>
  );
};

export default ParetoPeaksAndPotential;
