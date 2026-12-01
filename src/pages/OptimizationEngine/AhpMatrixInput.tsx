import { useMemo, useState } from 'react';
import { Alert, Button, Group, NumberInput, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { Scale } from 'lucide-react';
import { notifications } from '@mantine/notifications';
import { optimizationApi } from '../../services/api/optimizationApi';
import { objectiveLabel } from '../../components/charts/objectiveLabels';
import type { FitnessWeights } from '../../services/types/optimization.types';

interface AhpMatrixInputProps {
  /** Objetivos seleccionados para el frente (filas/columnas de la matriz). */
  objectives: string[];
  labels?: Record<string, string>;
  disabled: boolean;
  onWeightsApplied: (weights: Partial<Record<string, number>>) => void;
}

const DEFAULT_VALUE = 1;
const MAX_AHP_OBJECTIVES = 9;

/**
 * Matriz de comparación pareada AHP interactiva: triángulo superior
 * editable, inferior calculada como recíproca, diagonal fija en 1.
 * Errores de validación son específicos por celda, no genéricos.
 */
const AhpMatrixInput = ({ objectives, labels = {}, disabled, onWeightsApplied }: AhpMatrixInputProps) => {
  // Solo se guardan las celdas editadas (triángulo superior), indexadas por
  // NOMBRES de objetivo — sobreviven a reordenamientos del MultiSelect.
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [rawInput, setRawInput] = useState<Record<string, string>>({});
  const [invalidCells, setInvalidCells] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const isMobile = useMediaQuery('(max-width: 48em)');

  const matrix = useMemo<number[][]>(() => {
    const n = objectives.length;
    const m = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1 : DEFAULT_VALUE))
    );
    objectives.forEach((row, i) => {
      objectives.forEach((col, j) => {
        if (i < j) {
          const v = draft[`${row}|${col}`];
          if (v != null && Number.isFinite(v) && v > 0) {
            m[i][j] = v;
            m[j][i] = 1 / v;
          }
        }
      });
    });
    return m;
  }, [objectives, draft]);

  const labelOf = (name: string) => labels[name] ?? objectiveLabel(name);

  const setCell = (rowName: string, colName: string, raw: string | number) => {
    const value = typeof raw === 'number' ? raw : parseFloat(raw);
    const key = `${rowName}|${colName}`;
    // Texto crudo para que el input no "salte" mientras se escribe.
    setRawInput((prev) => ({ ...prev, [key]: String(raw) }));
    setInvalidCells((prev) => {
      const next = new Set(prev);
      if (!Number.isFinite(value) || value <= 0) next.add(key);
      else next.delete(key);
      return next;
    });
    if (!Number.isFinite(value) || value <= 0) {
      // Celda inválida: se excluye del draft para que la matriz use el
      // valor por defecto (1) en vez de un dato obsoleto.
      setDraft((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const isValid = useMemo(
    () => objectives.length >= 2 && invalidCells.size === 0,
    [objectives.length, invalidCells]
  );

  const applyWeights = async () => {
    if (!isValid) {
      notifications.show({
        color: 'red',
        title: 'Matriz incompleta',
        message: 'Todas las comparaciones deben ser números mayores que 0 (escala Saaty 1–9).',
      });
      return;
    }
    try {
      setLoading(true);
      const res = await optimizationApi.ahpWeights(matrix, objectives);
      if (!res.consistent) {
        notifications.show({
          color: 'yellow',
          title: 'AHP inconsistente',
          message: res.warnings[0] ?? `CR=${res.cr.toFixed(3)} supera el umbral 0.1 — revisa las comparaciones.`,
        });
      } else {
        notifications.show({ color: 'green', title: 'Pesos AHP aplicados', message: `Consistencia CR=${res.cr.toFixed(3)}` });
      }
      onWeightsApplied(res.weights as Partial<FitnessWeights>);
    } catch (e) {
      const detail = e instanceof Error ? e.message : 'Error calculando pesos AHP';
      notifications.show({ color: 'red', title: 'Error AHP', message: detail });
    } finally {
      setLoading(false);
    }
  };

  if (objectives.length < 2) {
    return (
      <Alert color="gray" variant="light" icon={<Scale size={16} />}>
        Selecciona al menos 2 criterios en «Criterios a ponderar» para usar el preset AHP.
      </Alert>
    );
  }

  return (
    <Stack gap="md">
      <Group gap="xs">
        <Scale size={15} />
        <Text size="sm" fw={600}>Preset AHP — comparación pareada</Text>
        <Text size="xs" c="dimmed">· edita el triángulo superior; la inferior se calcula sola</Text>
      </Group>

      {objectives.length > MAX_AHP_OBJECTIVES && (
        <Alert color="yellow" variant="light">
          {objectives.length} objetivos es excesivo para AHP (máx. recomendado {MAX_AHP_OBJECTIVES}).
          Los pesos serán menos confiables — considera reducir el set.
        </Alert>
      )}

      <Text size="xs" c="dimmed">
        Escala Saaty: 1 = igual importancia · 3 = moderada · 5 = fuerte · 9 = extrema.
        Escribe el valor en la fila vs columna (ej: si Eficiencia es 3× más importante que Cobertura, pon 3 en su celda).
      </Text>

      {isMobile ? (
        // Layout móvil: una tarjeta por criterio comparado, con un input por
        // cada criterio "superior". Más largo pero usable en pantallas angostas.
        <Stack gap="sm">
          {objectives.map((rowName, i) => {
            const counterparts = objectives.slice(i + 1);
            if (counterparts.length === 0) return null;
            return (
              <Paper
                key={rowName}
                withBorder
                radius="md"
                p="sm"
                style={{ borderLeft: '3px solid var(--brand)' }}
              >
                <Text size="xs" fw={700} mb="xs" style={{ letterSpacing: '0.04em' }}>
                  {labelOf(rowName)} es más importante que…
                </Text>
                <SimpleGrid cols={1} spacing="xs">
                  {counterparts.map((colName, offset) => {
                    const j = i + 1 + offset;
                    const hasError = invalidCells.has(`${rowName}|${colName}`);
                    const reciprocal = matrix[i]?.[j];
                    return (
                      <NumberInput
                        key={colName}
                        size="sm"
                        label={
                          <Text size="xs" c="dimmed" truncate>
                            {labelOf(colName)}
                            {reciprocal != null && reciprocal !== 1 && (
                              <Text span size="xs" c="dimmed"> · su respuesta: {reciprocal.toFixed(2)}</Text>
                            )}
                          </Text>
                        }
                        hideControls
                        decimalScale={2}
                        min={0}
                        value={rawInput[`${rowName}|${colName}`] ?? matrix[i]?.[j] ?? DEFAULT_VALUE}
                        onChange={(v) => setCell(rowName, colName, v)}
                        error={hasError}
                        disabled={disabled}
                      />
                    );
                  })}
                </SimpleGrid>
              </Paper>
            );
          })}
        </Stack>
      ) : (
      <div style={{ overflowX: 'auto', display: 'flex', justifyContent: 'center' }}>
        <table style={{ borderCollapse: 'separate', borderSpacing: 4, margin: '0 auto' }}>
          <thead>
            <tr>
              <th
                title="Cada celda editable pregunta: ¿cuántas veces es más importante el criterio de la fila que el de la columna?"
                style={{ fontSize: 10, color: 'var(--mantine-color-dimmed)', fontWeight: 600, padding: '4px 8px', textAlign: 'center', whiteSpace: 'nowrap' }}
              >
                ↓ fila<br />→ col
              </th>
              {objectives.map((name) => (
                <th
                  key={name}
                  title={`${labelOf(name)}: criterio de comparación`}
                  style={{ fontSize: 11, color: 'var(--mantine-color-dimmed)', fontWeight: 600, padding: '4px 6px', maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'center' }}
                >
                  {labelOf(name)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {objectives.map((rowName, i) => (
              <tr key={rowName}>
                <td
                  title={`${labelOf(rowName)}: criterio de la fila (el "más importante" de la comparación)`}
                  style={{ fontSize: 11, fontWeight: 600, color: 'var(--mantine-color-dimmed)', padding: '4px 8px', whiteSpace: 'nowrap' }}
                >
                  {labelOf(rowName)}
                </td>
                {objectives.map((colName, j) => {
                  const isDiag = i === j;
                  const isUpper = i < j;
                  const hasError = invalidCells.has(`${rowName}|${colName}`);
                  return (
                    <td key={colName} style={{ padding: 2 }}>
                      {isDiag ? (
                        <div
                          style={{
                            width: 64, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            borderRadius: 8, background: 'var(--brand-soft)', color: 'var(--brand)',
                            fontWeight: 700, fontSize: 13,
                          }}
                        >
                          1
                        </div>
                      ) : isUpper ? (
                        <NumberInput
                          size="xs"
                          w={72}
                          hideControls
                          decimalScale={2}
                          min={0}
                          value={rawInput[`${rowName}|${colName}`] ?? matrix[i]?.[j] ?? DEFAULT_VALUE}
                          onChange={(v) => setCell(rowName, colName, v)}
                          error={hasError}
                          disabled={disabled}
                          styles={{ input: { textAlign: 'center', fontFamily: 'ui-monospace, monospace' } }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 72, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
                            borderRadius: 8,
                            background: 'var(--mantine-color-default-hover)',
                            color: 'var(--mantine-color-dimmed)',
                            fontFamily: 'ui-monospace, monospace', fontSize: 12,
                          }}
                        >
                          {matrix[i]?.[j] != null ? matrix[i][j].toFixed(2) : '—'}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}

      {invalidCells.size > 0 && (
        <Text size="xs" c="red">
          {invalidCells.size} celda{invalidCells.size === 1 ? '' : 's'} con valor inválido — usa números mayores que 0.
        </Text>
      )}

      <Group>
        <Button
          size="xs"
          variant="light"
          loading={loading}
          onClick={applyWeights}
          disabled={disabled || !isValid}
        >
          Calcular pesos AHP
        </Button>
      </Group>
    </Stack>
  );
};

export default AhpMatrixInput;
