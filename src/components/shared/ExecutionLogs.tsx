import { useEffect, useRef } from 'react';
import { Card, ScrollArea, Stack, Text, ThemeIcon } from '@mantine/core';
import { Terminal } from 'lucide-react';

interface ExecutionLogsProps {
  logs: string[];
}

const ExecutionLogs = ({ logs }: ExecutionLogsProps) => {
  const logsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logsContainerRef.current) {
      logsContainerRef.current.scrollTop = logsContainerRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <Card withBorder padding="lg" radius="md">
      <Stack gap="md">
        <Stack gap={4}>
          <ThemeIcon variant="light" size="lg" radius="md">
            <Terminal size={18} />
          </ThemeIcon>
          <Text fw={700} size="lg">Logs de Ejecución</Text>
        </Stack>
        <ScrollArea
          ref={logsContainerRef}
          h={512}
          styles={{
            viewport: {
              '& > div': { display: 'block !important' },
            },
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--mantine-color-dark-9)',
              borderRadius: 'var(--mantine-radius-md)',
              padding: 'var(--mantine-spacing-md)',
              minHeight: '100%',
            }}
          >
            {logs.length === 0 ? (
              <Text ta="center" c="dimmed" py="xl" size="sm">
                Esperando ejecución...
              </Text>
            ) : (
              <pre
                style={{
                  color: 'var(--mantine-color-green-4)',
                  fontSize: 'var(--mantine-font-size-sm)',
                  fontFamily: 'monospace',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  margin: 0,
                }}
              >
                {logs.map((log, index) => (
                  <div key={index}>{log}</div>
                ))}
              </pre>
            )}
          </div>
        </ScrollArea>
      </Stack>
    </Card>
  );
};

export default ExecutionLogs;
