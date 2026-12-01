import { Badge, Button, Group, Modal, Stack, Text } from '@mantine/core';
import { PlugZap, RefreshCw, Terminal, WifiOff } from 'lucide-react';
import { useExecutionLogs } from '../../hooks/useExecutionLogs';
import ExecutionLogs from './ExecutionLogs';

interface ExecutionLogsModalProps {
  executionId: string | null;
  opened: boolean;
  onClose: () => void;
}

/** Modal con el stream WS de logs de una ejecución, con reconexión automática. */
const ExecutionLogsModal = ({ executionId, opened, onClose }: ExecutionLogsModalProps) => {
  const { logs, connected, attempt, reconnect } = useExecutionLogs(executionId, opened);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="sm">
          <Terminal size={18} />
          <Text fw={600}>Logs — {executionId}</Text>
          <Badge
            size="sm"
            variant="light"
            color={connected ? 'green' : 'gray'}
            leftSection={connected ? <PlugZap size={11} /> : <WifiOff size={11} />}
          >
            {connected ? 'En vivo' : 'Reconectando…'}
          </Badge>
        </Group>
      }
      size="xl"
      centered
    >
      <Stack gap="sm">
        {!connected && attempt > 0 && (
          <Text size="xs" c="dimmed">
            Sin conexión al stream; reintentando cada 3s
            (intento {attempt}). Los logs históricos pueden no estar disponibles.
          </Text>
        )}
        <ExecutionLogs logs={logs} />
        <Group justify="flex-end">
          <Button
            size="compact-sm"
            variant="light"
            leftSection={<RefreshCw size={14} />}
            onClick={reconnect}
          >
            Reconectar
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
};

export default ExecutionLogsModal;
