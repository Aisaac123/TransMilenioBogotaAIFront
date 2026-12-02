import { useState } from 'react';
import {
  Button,
  Group,
  Modal,
  NumberInput,
  Paper,
  SegmentedControl,
  Slider,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { Settings2 } from 'lucide-react';
import { mapsApi } from '../../../services/api/mapsApi';
import type { DemandMode, MapDatasetDetail } from '../../../services/types/maps.types';

interface DatasetSettingsPanelProps {
  dataset: MapDatasetDetail;
  onSaved: (dataset: MapDatasetDetail) => void;
}

/** Ajustes del dataset (§9.1 DatasetSettingsPanel): workers por defecto de
 * import/export + modo de demanda. PATCH /datasets/{id}. */
const DatasetSettingsPanel = ({ dataset, onSaved }: DatasetSettingsPanelProps) => {
  const [opened, setOpened] = useState(false);
  const [importWorkers, setImportWorkers] = useState(dataset.import_workers || 4);
  const [exportWorkers, setExportWorkers] = useState(dataset.export_workers || 2);
  const [demandMode, setDemandMode] = useState<DemandMode>(dataset.demand_mode || 'real');
  const [syntheticWeight, setSyntheticWeight] = useState(dataset.synthetic_weight ?? 0.5);
  const [saving, setSaving] = useState(false);

  // Resync del formulario cuando cambia el dataset (patrón "adjust state
  // during render" — evita el efecto + setState en cascada).
  const [prevDataset, setPrevDataset] = useState(dataset);
  if (dataset !== prevDataset) {
    setPrevDataset(dataset);
    setImportWorkers(dataset.import_workers || 4);
    setExportWorkers(dataset.export_workers || 2);
    setDemandMode(dataset.demand_mode || 'real');
    setSyntheticWeight(dataset.synthetic_weight ?? 0.5);
  }

  const save = async () => {
    setSaving(true);
    try {
      await mapsApi.patchDataset(dataset.id, {
        import_workers: importWorkers,
        export_workers: exportWorkers,
        demand_mode: demandMode,
        synthetic_weight: syntheticWeight,
      });
      const fresh = await mapsApi.getDataset(dataset.id);
      onSaved(fresh);
      notifications.show({ color: 'green', message: 'Ajustes guardados' });
      setOpened(false);
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al guardar',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Tooltip label="Ajustes del dataset" position="bottom">
        <Paper
          withBorder
          radius="lg"
          px="sm"
          py={6}
          style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
          onClick={() => setOpened(true)}
        >
          <Settings2 size={15} />
        </Paper>
      </Tooltip>

      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={`Ajustes — ${dataset.name}`}
        size="sm"
      >
        <Stack gap="md">
          <Group grow>
            <NumberInput
              label="Workers de importación"
              min={1}
              max={16}
              value={importWorkers}
              onChange={(v) => setImportWorkers(typeof v === 'number' ? v : 1)}
            />
            <NumberInput
              label="Workers de exportación"
              min={1}
              max={16}
              value={exportWorkers}
              onChange={(v) => setExportWorkers(typeof v === 'number' ? v : 1)}
            />
          </Group>
          <div>
            <Text size="xs" c="dimmed" mb={4}>Modo de demanda</Text>
            <SegmentedControl
              fullWidth
              value={demandMode}
              onChange={(v) => setDemandMode(v as DemandMode)}
              data={[
                { value: 'real', label: 'Real' },
                { value: 'synthetic', label: 'Sintética' },
                { value: 'blend', label: 'Mezcla' },
              ]}
            />
          </div>
          {demandMode === 'blend' && (
            <div>
              <Text size="xs" c="dimmed" mb={4}>
                Peso demanda sintética: {Math.round(syntheticWeight * 100)}%
              </Text>
              <Slider
                min={0}
                max={1}
                step={0.05}
                value={syntheticWeight}
                onChange={setSyntheticWeight}
                label={(v) => `${Math.round(v * 100)}%`}
              />
            </div>
          )}
          <Group justify="flex-end">
            <Button variant="light" onClick={() => setOpened(false)}>Cancelar</Button>
            <Button onClick={() => void save()} loading={saving}>Guardar</Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
};

export default DatasetSettingsPanel;
