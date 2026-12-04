import {
  Badge,
  Button,
  Group,
  Progress,
  Stack,
  Tabs,
  Text,
} from '@mantine/core';
import { MapPin, Route } from 'lucide-react';
import type { ConnectionPair } from '../../../hooks/useMapEditor';
import type {
  MapJob,
  MapJobStatus,
  MapStopListItem,
} from '../../../services/types/maps.types';
import StopInspector from './StopInspector';

const JOB_STATUS_COLOR: Record<MapJobStatus, string> = {
  pending: 'blue',
  running: 'blue',
  completed: 'green',
  failed: 'red',
  cancelled: 'gray',
};

const KIND_LABEL: Record<string, string> = {
  import: 'Importación',
  export: 'Exportación',
  recompute: 'Recálculo',
  road_import: 'Red vial OSM',
};

interface EditorSidePanelProps {
  selectedStop: MapStopListItem | null;
  onCloseInspector: () => void;
  onInspectorSaved: (updated: MapStopListItem) => void;
  onInspectorDeleted: () => void;
  connectFirst: MapStopListItem | null;
  connectionPair: ConnectionPair | null;
  onCreateVirtualEdge: () => void;
  distanceResult: {
    network_km: number | null;
    straight_km: number | null;
    snapped: boolean;
  } | null;
  distanceLoading: boolean;
  onResetConnection: () => void;
  jobs: MapJob[];
}

/** Panel lateral del editor con pestañas: parada / conexión / tareas. */
const EditorSidePanel = ({
  selectedStop,
  onCloseInspector,
  onInspectorSaved,
  onInspectorDeleted,
  connectFirst,
  connectionPair,
  onCreateVirtualEdge,
  distanceResult,
  distanceLoading,
  onResetConnection,
  jobs,
}: EditorSidePanelProps) => (
  <aside className="map-side">
    <Tabs defaultValue="stop" className="map-side-tabs">
      <Tabs.List grow>
        <Tabs.Tab value="stop" leftSection={<MapPin size={14} />}>
          Parada
        </Tabs.Tab>
        <Tabs.Tab value="link" leftSection={<Route size={14} />}>
          Conexión
        </Tabs.Tab>
        <Tabs.Tab value="jobs">
          Tareas
          {jobs.length > 0 && (
            <Badge size="xs" variant="light" ml={6}>
              {jobs.length}
            </Badge>
          )}
        </Tabs.Tab>
      </Tabs.List>

      <Tabs.Panel value="stop" className="map-side-panel">
        {selectedStop ? (
          <StopInspector
            key={selectedStop.id}
            stop={selectedStop}
            onClose={onCloseInspector}
            onSaved={onInspectorSaved}
            onDeleted={onInspectorDeleted}
          />
        ) : (
          <Stack align="center" gap="xs" py="xl">
            <MapPin size={28} opacity={0.4} />
            <Text size="sm" c="dimmed" ta="center">
              Selecciona una parada en el mapa para editarla, o usa la
              herramienta «Añadir parada» para crear una.
            </Text>
          </Stack>
        )}
      </Tabs.Panel>

      <Tabs.Panel value="link" className="map-side-panel">
        <Stack gap="sm">
          <Text size="sm" fw={600}>Distancia por la red</Text>
          <Text size="xs" c="dimmed">
            Con la herramienta «Conectar paradas» haz click en dos paradas:
            la primera es el origen y la segunda el destino.
          </Text>
          {connectFirst && (
            <Text size="sm">
              Origen:{' '}
              <b>{connectFirst.name}</b>
              {distanceLoading && ' — calculando…'}
            </Text>
          )}
          {distanceResult && (
            <Stack gap={4}>
              <Text size="sm">
                Red:{' '}
                <b>{distanceResult.network_km?.toFixed(2) ?? '—'} km</b>
                {' · '}Recta:{' '}
                {distanceResult.straight_km?.toFixed(2) ?? '—'} km
              </Text>
              {distanceResult.snapped && (
                <Text size="xs" c="dimmed">
                  Extremos ajustados a la red vial
                </Text>
              )}
              {connectionPair && (
                <Button
                  size="compact-xs"
                  variant="light"
                  color="yellow"
                  onClick={onCreateVirtualEdge}
                  style={{ alignSelf: 'flex-start' }}
                >
                  Guardar como arista virtual
                </Button>
              )}
              <Button
                size="compact-xs"
                variant="subtle"
                onClick={onResetConnection}
                style={{ alignSelf: 'flex-start' }}
              >
                Limpiar
              </Button>
            </Stack>
          )}
        </Stack>
      </Tabs.Panel>

      <Tabs.Panel value="jobs" className="map-side-panel">
        {jobs.length === 0 ? (
          <Stack align="center" gap="xs" py="xl">
            <Text size="sm" c="dimmed" ta="center">
              Sin tareas todavía. Las importaciones, exportaciones y
              recálculos aparecen aquí con su progreso.
            </Text>
          </Stack>
        ) : (
          <Stack gap="sm">
            {jobs.slice(0, 12).map((job) => (
              <Stack key={job.id} gap={2}>
                <Group justify="space-between">
                  <Text size="xs">
                    {KIND_LABEL[job.kind] ?? job.kind}
                    {job.stage ? ` · ${job.stage}` : ''}
                  </Text>
                  <Badge
                    size="xs"
                    variant="light"
                    color={JOB_STATUS_COLOR[job.status]}
                  >
                    {job.status}
                  </Badge>
                </Group>
                {(job.status === 'pending' || job.status === 'running') && (
                  <Progress value={job.progress} size="xs" animated />
                )}
                {job.error && (
                  <Text size="xs" c="red" lineClamp={2}>{job.error}</Text>
                )}
              </Stack>
            ))}
          </Stack>
        )}
      </Tabs.Panel>
    </Tabs>
  </aside>
);

export default EditorSidePanel;
