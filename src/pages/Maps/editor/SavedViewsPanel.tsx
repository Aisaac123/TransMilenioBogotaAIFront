import { useCallback, useEffect, useState } from 'react';
import {
  ActionIcon,
  Button,
  Group,
  Modal,
  Paper,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Bookmark, Star, Trash2 } from 'lucide-react';
import type L from 'leaflet';
import { mapsApi } from '../../../services/api/mapsApi';
import type { MapSavedView } from '../../../services/types/maps.types';

interface SavedViewsPanelProps {
  datasetId: string;
  mapRef: React.MutableRefObject<L.Map | null>;
  layers: Record<string, unknown>;
  onApplied?: (view: MapSavedView) => void;
}

/** Vistas guardadas del dataset (§9.2 SavedViewsPanel): guarda/restaura
 * viewport + capas (heatmap incluido en ``layers``). */
const SavedViewsPanel = ({ datasetId, mapRef, layers, onApplied }: SavedViewsPanelProps) => {
  const [views, setViews] = useState<MapSavedView[]>([]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setViews(await mapsApi.listViews(datasetId));
    } catch {
      setViews([]);
    }
  }, [datasetId]);

  useEffect(() => {
    const id = setTimeout(() => { void refresh(); }, 0);
    return () => clearTimeout(id);
  }, [refresh]);

  const save = async () => {
    const map = mapRef.current;
    if (!map || !name.trim()) return;
    const center = map.getCenter();
    try {
      await mapsApi.createView(datasetId, {
        name: name.trim(),
        viewport: { center: [center.lat, center.lng], zoom: map.getZoom() },
        layers,
        is_default: isDefault,
      });
      notifications.show({ color: 'green', message: `Vista "${name.trim()}" guardada` });
      setSaveOpen(false);
      setName('');
      setIsDefault(false);
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al guardar',
      });
    }
  };

  const apply = (view: MapSavedView) => {
    const map = mapRef.current;
    const vp = view.viewport_json;
    if (map && vp?.center) {
      map.setView([vp.center[0], vp.center[1]], vp.zoom ?? map.getZoom());
    }
    onApplied?.(view);
    notifications.show({ color: 'blue', message: `Vista "${view.name}" aplicada` });
  };

  const remove = async (view: MapSavedView) => {
    try {
      await mapsApi.deleteView(view.id);
      void refresh();
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al eliminar',
      });
    }
  };

  return (
    <>
      <Paper withBorder radius="lg" px="sm" py={6} className="section-card">
        <Group gap={4} wrap="nowrap">
          <Tooltip label="Vistas guardadas" position="bottom">
            <ActionIcon
              variant="subtle"
              color="gray"
              onClick={() => setSaveOpen(true)}
              aria-label="Guardar vista actual"
            >
              <Bookmark size={15} />
            </ActionIcon>
          </Tooltip>
          <ScrollArea type="never" style={{ maxWidth: 260 }}>
            <Group gap={4} wrap="nowrap">
              {views.slice(0, 6).map((v) => (
                <Tooltip key={v.id} label={v.name} position="bottom">
                  <Button
                    size="compact-xs"
                    variant={v.is_default ? 'light' : 'subtle'}
                    color={v.is_default ? 'yellow' : 'gray'}
                    leftSection={v.is_default ? <Star size={11} /> : undefined}
                    onClick={() => apply(v)}
                  >
                    {v.name.length > 14 ? `${v.name.slice(0, 13)}…` : v.name}
                  </Button>
                </Tooltip>
              ))}
              {views.length === 0 && (
                <Text size="xs" c="dimmed">sin vistas</Text>
              )}
            </Group>
          </ScrollArea>
        </Group>
      </Paper>

      <Modal
        opened={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Guardar vista actual"
        size="sm"
      >
        <Stack gap="sm">
          <TextInput
            label="Nombre"
            placeholder="p.ej. Corredor Troncal AM"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
          />
          <Button
            variant={isDefault ? 'filled' : 'light'}
            color={isDefault ? 'yellow' : 'gray'}
            size="xs"
            leftSection={<Star size={13} />}
            onClick={() => setIsDefault(!isDefault)}
          >
            {isDefault ? 'Vista por defecto' : 'Marcar como por defecto'}
          </Button>
          <Group justify="flex-end">
            {views.length > 0 && (
              <ScrollArea style={{ maxHeight: 140, flex: 1 }}>
                <Stack gap={2}>
                  {views.map((v) => (
                    <Group key={v.id} justify="space-between" gap="xs">
                      <Text
                        size="xs"
                        style={{ cursor: 'pointer' }}
                        onClick={() => { apply(v); setSaveOpen(false); }}
                      >
                        {v.is_default ? '★ ' : ''}{v.name}
                      </Text>
                      <ActionIcon
                        size="xs"
                        variant="subtle"
                        color="red"
                        onClick={() => void remove(v)}
                        aria-label={`Eliminar ${v.name}`}
                      >
                        <Trash2 size={12} />
                      </ActionIcon>
                    </Group>
                  ))}
                </Stack>
              </ScrollArea>
            )}
            <Button onClick={() => void save()} disabled={!name.trim()}>
              Guardar
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
};

export default SavedViewsPanel;
