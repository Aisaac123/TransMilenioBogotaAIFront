import { useCallback, useState } from 'react';
import { Badge, Button, Group, Modal, Stack, Text } from '@mantine/core';
import { PlugZap, RefreshCw, Terminal, WifiOff } from 'lucide-react';
import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import { useWebSocket } from '../../hooks/useWebSocket';
import ExecutionLogs from './ExecutionLogs';

interface ExecutionLogsModalProps {
  executionId: string | null;
  opened: boolean;
  onClose: () => void;
}

interface WsLog {
  timestamp: string;
  level: string;
  source: string;
  type: string;
  message: string;
}

const MAX_LOGS = 2000;
const RECONNECT_MS = 3000;

/** Modal con el stream WS de logs de una ejecución, con reconexión automática. */
const ExecutionLogsModal = ({ executionId, opened, onClose }: ExecutionLogsModalProps) => {
  const [logs, setLogs] = useState<string[]>([]);
  // Reset derivado en render (patrón oficial): al abrir con otra ejecución
  // se limpia el historial; los reintentos del WS lo conservan.
  const openKey = opened ? executionId : null;
  const [prevOpenKey, setPrevOpenKey] = useState<string | null>(null);
  if (openKey !== prevOpenKey) {
    setPrevOpenKey(openKey);
    if (openKey) setLogs([]);
  }

  const wsUrl = executionId && opened
    ? `${API_CONFIG.BASE_URL.replace(/^http/, 'ws')}${API_ENDPOINTS.WS_LOGS(executionId)}`
    : null;

  const pushLog = useCallback((line: string) => {
    setLogs((prev) => [...prev.slice(-(MAX_LOGS - 1)), line]);
  }, []);

  const handleMessage = useCallback((raw: string) => {
    try {
      const log = JSON.parse(raw) as WsLog;
      const time = new Date(log.timestamp).toLocaleTimeString();
      pushLog(`[${time}] [${(log.level || '').toUpperCase()}] ${log.message}`);
    } catch {
      pushLog(String(raw));
    }
  }, [pushLog]);

  const { connected, attempt, reconnect } = useWebSocket({
    url: wsUrl,
    enabled: opened && !!executionId,
    onMessage: handleMessage,
    reconnectMs: RECONNECT_MS,
  });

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
            Sin conexión al stream; reintentando cada {RECONNECT_MS / 1000}s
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
