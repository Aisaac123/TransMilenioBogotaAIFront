import { useState } from 'react';
import {
  Button,
  Card,
  Group,
  NumberInput,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Plus, Save, Trash2, X } from 'lucide-react';
import { mapsApi } from '../../../services/api/mapsApi';
import type { MapStopListItem } from '../../../services/types/maps.types';
import ConfirmDialog from './ConfirmDialog';

interface StopInspectorProps {
  stop: MapStopListItem | null;
  onClose: () => void;
  onSaved: (updated: MapStopListItem) => void;
  onDeleted: () => void;
}

/** Panel lateral de edición rápida de la parada seleccionada (§9.4). */
const StopInspector = ({
  stop,
  onClose,
  onSaved,
  onDeleted,
}: StopInspectorProps) => {
  // El padre monta con key={stop.id}: el estado inicial se toma una vez.
  const [form, setForm] = useState(() => ({
    name: stop?.name ?? '',
    lat: stop?.lat ?? 0,
    lon: stop?.lon ?? 0,
    demand: stop?.demand ?? 0,
    stratum: stop?.stratum != null ? String(stop.stratum) : '',
    zone_id: stop?.zone_id ?? '',
    is_active: stop?.is_active ?? true,
    attrs: Object.entries((stop?.attrs ?? {}) as Record<string, unknown>)
      .filter(([, v]) => typeof v === 'number')
      .map(([k, v]) => ({ key: k, value: String(v) })),
  }));
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!stop) return null;

  // attrs_json: solo pares key→número con key no vacío (§9.3 — alimenta
  // las variables attrs.* del heatmap).
  const attrsPayload: Record<string, number> = {};
  for (const row of form.attrs) {
    const key = row.key.trim();
    const value = Number(row.value);
    if (key && Number.isFinite(value)) attrsPayload[key] = value;
  }

  const save = async () => {
    setSaving(true);
    try {
      const updated = (await mapsApi.patchStop(stop.id, {
        name: form.name,
        lat: form.lat,
        lon: form.lon,
        demand: form.demand,
        stratum: form.stratum === '' ? undefined : Number(form.stratum),
        zone_id: form.zone_id || undefined,
        is_active: form.is_active,
        attrs: attrsPayload,
      }));
      notifications.show({ color: 'green', message: 'Parada actualizada' });
      onSaved(updated);
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al guardar',
      });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await mapsApi.deleteStop(stop.id);
      notifications.show({ color: 'green', message: 'Parada eliminada' });
      onDeleted();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al eliminar',
      });
    }
  };

  return (
    <Card withBorder radius="lg" padding="md" className="section-card">
      <Stack gap="sm">
        <Group justify="space-between">
          <Text fw={600} size="sm">
            {stop.name}
          </Text>
          <Button variant="subtle" size="compact-xs" onClick={onClose} aria-label="Cerrar">
            <X size={14} />
          </Button>
        </Group>
        <Text size="xs" c="dimmed">
          {stop.stop_key}
        </Text>
        <TextInput
          label="Nombre"
          size="xs"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.currentTarget.value })}
        />
        <Group grow>
          <NumberInput
            label="Lat"
            size="xs"
            decimalScale={6}
            value={form.lat}
            onChange={(v) => setForm({ ...form, lat: Number(v) || 0 })}
          />
          <NumberInput
            label="Lon"
            size="xs"
            decimalScale={6}
            value={form.lon}
            onChange={(v) => setForm({ ...form, lon: Number(v) || 0 })}
          />
        </Group>
        <Group grow>
          <NumberInput
            label="Demanda"
            size="xs"
            decimalScale={2}
            min={0}
            value={form.demand}
            onChange={(v) => setForm({ ...form, demand: Number(v) || 0 })}
          />
          <TextInput
            label="Estrato"
            size="xs"
            value={form.stratum}
            onChange={(e) => setForm({ ...form, stratum: e.currentTarget.value })}
          />
        </Group>
        <TextInput
          label="Zona"
          size="xs"
          value={form.zone_id}
          onChange={(e) => setForm({ ...form, zone_id: e.currentTarget.value })}
        />
        <Switch
          label="Activa"
          size="sm"
          checked={form.is_active}
          onChange={(e) => setForm({ ...form, is_active: e.currentTarget.checked })}
        />
        <Stack gap={4}>
          <Group justify="space-between">
            <Text size="xs" fw={600} c="dimmed">
              Atributos
            </Text>
            <Button
              size="compact-xs"
              variant="subtle"
              leftSection={<Plus size={12} />}
              onClick={() =>
                setForm({ ...form, attrs: [...form.attrs, { key: '', value: '0' }] })
              }
            >
              Añadir
            </Button>
          </Group>
          {form.attrs.map((row, idx) => (
            <Group key={idx} gap={4} wrap="nowrap">
              <TextInput
                size="xs"
                placeholder="clave"
                style={{ flex: 1 }}
                value={row.key}
                onChange={(e) => {
                  const attrs = [...form.attrs];
                  attrs[idx] = { ...row, key: e.currentTarget.value };
                  setForm({ ...form, attrs });
                }}
              />
              <NumberInput
                size="xs"
                placeholder="valor"
                style={{ width: 90 }}
                value={row.value === '' ? '' : Number(row.value)}
                onChange={(v) => {
                  const attrs = [...form.attrs];
                  attrs[idx] = { ...row, value: String(v ?? '') };
                  setForm({ ...form, attrs });
                }}
              />
              <Button
                size="compact-xs"
                variant="subtle"
                color="red"
                onClick={() =>
                  setForm({ ...form, attrs: form.attrs.filter((_, i) => i !== idx) })
                }
                aria-label="Quitar atributo"
              >
                <Trash2 size={12} />
              </Button>
            </Group>
          ))}
        </Stack>
        <Group justify="space-between">
          <Button
            size="xs"
            variant="light"
            color="red"
            leftSection={<Trash2 size={14} />}
            onClick={() => setConfirmDelete(true)}
          >
            Eliminar
          </Button>
          <Button
            size="xs"
            leftSection={<Save size={14} />}
            loading={saving}
            onClick={save}
          >
            Guardar
          </Button>
        </Group>
      </Stack>
      <ConfirmDialog
        state={
          confirmDelete
            ? {
                title: 'Eliminar parada',
                message: `Se eliminará "${stop.name}" (${stop.stop_key}) del dataset.`,
                confirmLabel: 'Eliminar',
                danger: true,
                onConfirm: () => void remove(),
              }
            : null
        }
        onClose={() => setConfirmDelete(false)}
      />
    </Card>
  );
};

export default StopInspector;
