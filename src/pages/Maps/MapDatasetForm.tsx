import { useState } from 'react';
import {
  Button,
  Group,
  Modal,
  Select,
  Stack,
  Textarea,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import type { MapDataset } from '../../services/types/maps.types';

interface MapDatasetFormProps {
  opened: boolean;
  onClose: () => void;
  /** Datasets existentes para "duplicar desde" (from_dataset_id). */
  datasets: MapDataset[];
  onSubmit: (payload: {
    name: string;
    description?: string;
    from_dataset_id?: string;
  }) => Promise<unknown>;
}

/** Modal de creación de dataset: vacío o duplicado de uno existente. */
const MapDatasetForm = ({
  opened,
  onClose,
  datasets,
  onSubmit,
}: MapDatasetFormProps) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fromId, setFromId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setName('');
    setDescription('');
    setFromId(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      notifications.show({
        color: 'red',
        title: 'Nombre requerido',
        message: 'El dataset necesita un nombre.',
      });
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() || undefined,
        from_dataset_id: fromId ?? undefined,
      });
      notifications.show({
        color: 'green',
        title: 'Dataset creado',
        message: `"${name.trim()}" está listo.`,
      });
      handleClose();
    } catch (err) {
      notifications.show({
        color: 'red',
        title: 'Error al crear',
        message: err instanceof Error ? err.message : 'Error desconocido',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title="Nuevo dataset"
      centered
      size="md"
    >
      <Stack gap="md">
        <TextInput
          label="Nombre"
          placeholder="p. ej. Bogotá Norte v2"
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          required
          maxLength={200}
          data-autofocus
        />
        <Textarea
          label="Descripción"
          placeholder="Opcional — propósito o cambios respecto al dataset base"
          value={description}
          onChange={(e) => setDescription(e.currentTarget.value)}
          autosize
          minRows={2}
          maxRows={4}
        />
        <Select
          label="Duplicar desde"
          placeholder="Dataset vacío (desde cero)"
          data={datasets.map((d) => ({ value: d.id, label: d.name }))}
          value={fromId}
          onChange={setFromId}
          clearable
          searchable
        />
        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={handleClose}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} loading={saving}>
            Crear dataset
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
};

export default MapDatasetForm;
