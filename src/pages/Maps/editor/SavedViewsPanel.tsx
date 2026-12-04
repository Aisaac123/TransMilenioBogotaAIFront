import { useCallback, useEffect, useState } from 'react';
import {
  ActionIcon,
  Button,
  Group,
  Modal,
  ScrollArea,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Bookmark, Star, Trash2 } from 'lucide-react';
import { mapsApi } from '../../../services/api/mapsApi';
import type { MapSavedView } from '../../../services/types/maps.types';
import type { EditorMapHandle } from './MapCanvas';

interface SavedViewsPanelProps {
  datasetId: string;
  mapRef: React.MutableRefObject<EditorMapHandle | null>;
  layers: Record<string, unknown>;
  onApplied?: (view: MapSavedView) => void;
}

/** Vistas guardadas del dataset (§9.2): tarjeta flotante sobre el mapa.
 * Guarda/restaura viewport + capas (heatmap incluido en ``layers``). */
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
        viewport: { center: [center.lat, center.lon], zoom: map.getZoom() },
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
      map.setView({ lat: vp.center[0], lon: vp.center[1] }, vp.zoom ?? map.getZoom());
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
      <div className="map-glass" style={{ padding: '10px 12px', minWidth: 190 }}>
        <Group justify="space-between" mb={views.length > 0 ? 6 : 0} wrap="nowrap">
          <Text
            size="xs"
            fw={700}
            c="dimmed"
            style={{ letterSpacing: '0.06em', textTransform: 'uppercase' }}
          >
            Vistas
          </Text>
          <Tooltip label="Guardar vista actual" position="left" withArrow>
            <ActionIcon
              variant="subtle"
              size="sm"
              onClick={() => setSaveOpen(true)}
              aria-label="Guardar vista actual"
            >
              <Bookmark size={14} />
            </ActionIcon>
          </Tooltip>
        </Group>
        {views.length === 0 ? (
          <Text size="xs" c="dimmed">
            Sin vistas — guarda la actual con el marcador
          </Text>
        ) : (
          <ScrollArea mah={180} type="auto">
            <Stack gap={2}>
              {views.map((v) => (
                <Group
                  key={v.id}
                  justify="space-between"
                  gap={4}
                  wrap="nowrap"
                  style={{ cursor: 'pointer', borderRadius: 8, padding: '3px 6px' }}
                  className="map-view-row"
                  onClick={() => apply(v)}
                >
                  <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
                    {v.is_default && (
                      <Star size={11} color="var(--mantine-color-yellow-4)" fill="currentColor" />
                    )}
                    <Text size="xs" truncate>{v.name}</Text>
                  </Group>
                  <ActionIcon
                    size="xs"
                    variant="subtle"
                    color="red"
                    onClick={(e) => {
                      e.stopPropagation();
                      void remove(v);
                    }}
                    aria-label={`Eliminar ${v.name}`}
                  >
                    <Trash2 size={11} />
                  </ActionIcon>
                </Group>
              ))}
            </Stack>
          </ScrollArea>
        )}
      </div>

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
