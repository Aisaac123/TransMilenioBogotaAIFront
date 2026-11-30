import { useCallback, useEffect, useRef, useState } from 'react';
import { Badge, Button, Group, Modal, Stack, Text } from '@mantine/core';
import { PlugZap, RefreshCw, Terminal, WifiOff } from 'lucide-react';
import { API_CONFIG, API_ENDPOINTS } from '../../config/api';
import { authenticatedWsUrl } from '../../services/api/authenticatedWsUrl';
import { ensureFreshToken } from '../../services/api/http';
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
  const [connected, setConnected] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closedByUserRef = useRef(false);

  const pushLog = useCallback((line: string) => {
    setLogs((prev) => [...prev.slice(-(MAX_LOGS - 1)), line]);
  }, []);

  useEffect(() => {
    if (!opened || !executionId) return;
    closedByUserRef.current = false;

    let disposed = false;
    let didReset = false;

    const connect = async () => {
      if (disposed || closedByUserRef.current) return;
      try {
        await ensureFreshToken().catch(() => {});
        if (disposed || closedByUserRef.current) return;
        // Limpiar solo en la primera conexión de esta apertura; los
        // reintentos conservan el historial ya recibido.
        if (!didReset) {
          didReset = true;
          setLogs([]);
        }
        setConnected(false);
        const base = API_CONFIG.BASE_URL.replace(/^http/, 'ws');
        const ws = new WebSocket(
          authenticatedWsUrl(`${base}${API_ENDPOINTS.WS_LOGS(executionId)}`)
        );
        wsRef.current = ws;

        ws.onopen = () => {
          if (disposed) return;
          setConnected(true);
          setAttempt(0);
          pushLog('— conectado al stream de logs —');
        };

        ws.onmessage = (event) => {
          try {
            const log = JSON.parse(event.data) as WsLog;
            const time = new Date(log.timestamp).toLocaleTimeString();
            pushLog(`[${time}] [${(log.level || '').toUpperCase()}] ${log.message}`);
          } catch {
            pushLog(String(event.data));
          }
        };

        ws.onerror = () => ws.close();

        ws.onclose = () => {
          if (disposed || closedByUserRef.current) return;
          setConnected(false);
          wsRef.current = null;
          setAttempt((n) => n + 1);
          retryRef.current = setTimeout(() => { void connect(); }, RECONNECT_MS);
        };
      } catch {
        if (!disposed && !closedByUserRef.current) {
          setAttempt((n) => n + 1);
          retryRef.current = setTimeout(() => { void connect(); }, RECONNECT_MS);
        }
      }
    };

    void connect();

    return () => {
      disposed = true;
      closedByUserRef.current = true;
      if (retryRef.current) clearTimeout(retryRef.current);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [opened, executionId, pushLog]);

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
            onClick={() => {
              wsRef.current?.close();
              setAttempt(0);
            }}
          >
            Reconectar
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
};

export default ExecutionLogsModal;
