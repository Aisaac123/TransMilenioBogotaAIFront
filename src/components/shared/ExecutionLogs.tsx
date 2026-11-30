import { useEffect, useRef } from 'react';
import { Card, ScrollArea, Stack, Text } from '@mantine/core';
import { Terminal } from 'lucide-react';
import SectionHeader from '../ui/SectionHeader';

interface ExecutionLogsProps {
  logs: string[];
}

const ExecutionLogs = ({ logs }: ExecutionLogsProps) => {
  const logsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = logsContainerRef.current;
    if (!el) return;
    // Solo bajar al final si el usuario ya estaba cerca del final;
    // si está leyendo arriba no se le mueve el scroll.
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    if (nearBottom) {
      el.scrollTop = el.scrollHeight;
    }
  }, [logs]);

  return (
    <Card withBorder padding="lg" radius="lg">
      <Stack gap="lg">
        <SectionHeader
          title="Logs de Ejecución"
          description="Salida en tiempo real del algoritmo"
          icon={<Terminal size={18} />}
        />

        <div
          style={{
            backgroundColor: '#0a0a0c',
            border: '1px solid var(--mantine-color-default-border)',
            borderRadius: 'var(--mantine-radius-lg)',
            overflow: 'hidden',
          }}
        >
          {/* Barra de ventana estilo terminal */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 14px',
              borderBottom: '1px solid var(--mantine-color-default-border)',
              backgroundColor: 'rgba(255,255,255,0.02)',
            }}
          >
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57' }} />
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e' }} />
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840' }} />
            <Text size="xs" c="dimmed" ff="monospace" ml={8}>
              execution.log — {logs.length} líneas
            </Text>
          </div>
          <ScrollArea
            ref={logsContainerRef}
            h={480}
            styles={{
              viewport: {
                '& > div': { display: 'block !important' },
              },
            }}
          >
            <div style={{ padding: 'var(--mantine-spacing-md)', minHeight: '100%' }}>
              {logs.length === 0 ? (
                <Text ta="center" c="dimmed" py="xl" size="sm" ff="monospace">
                  $ esperando ejecución<span className="cursor-blink">▌</span>
                </Text>
              ) : (
                <pre
                  style={{
                    color: '#7ee787',
                    fontSize: 'var(--mantine-font-size-sm)',
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    margin: 0,
                    lineHeight: 1.7,
                  }}
                >
                  {logs.map((log, index) => (
                    <div key={index}>{log}</div>
                  ))}
                </pre>
              )}
            </div>
          </ScrollArea>
        </div>
      </Stack>
    </Card>
  );
};

export default ExecutionLogs;
