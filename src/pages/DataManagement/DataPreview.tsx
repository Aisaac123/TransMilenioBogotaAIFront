import { ActionIcon, Badge, Card, Group, Stack, Text, ThemeIcon, Tooltip } from '@mantine/core';
import { Database, FileSpreadsheet, FileText, Trash2 } from 'lucide-react';
import type { UploadedFile } from '../../hooks/useDataManagement';
import SectionHeader from '../../components/ui/SectionHeader';
import EmptyState from '../../components/ui/EmptyState';

interface DataPreviewProps {
  files: UploadedFile[];
  onDelete: (fileId: string) => void;
}

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${Math.round(bytes / Math.pow(k, i) * 100) / 100} ${sizes[i]}`;
};

const fileIcon = (type: UploadedFile['type']) =>
  type === 'gtfs' ? <Database size={16} /> : <FileSpreadsheet size={16} />;

const DataPreview = ({ files, onDelete }: DataPreviewProps) => {
  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <SectionHeader
          title="Archivos en sesión"
          description={files.length > 0 ? `${files.length} archivo${files.length === 1 ? '' : 's'} verificado${files.length === 1 ? '' : 's'} localmente` : 'Verificación local de formato y tamaño'}
          icon={<FileText size={18} />}
        />

        {files.length === 0 ? (
          <EmptyState
            icon={<FileText size={22} />}
            title="Sin archivos en sesión"
            description="Arrastra un GTFS .zip o una matriz de demanda para verificarlo."
          />
        ) : (
          <Stack gap="xs">
            {files.map((file) => (
              <div key={file.id} className="file-row" style={{ padding: '10px 14px' }}>
                <Group justify="space-between" wrap="nowrap" gap="sm">
                  <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                    <ThemeIcon
                      variant="default"
                      radius="md"
                      size="md"
                      className="icon-tile-accent"
                      style={file.status === 'invalid' ? { color: 'var(--mantine-color-red-6)' } : undefined}
                    >
                      {fileIcon(file.type)}
                    </ThemeIcon>
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" fw={600} ff="monospace" truncate>
                        {file.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {formatFileSize(file.size)} · {file.type === 'gtfs' ? 'GTFS' : 'Matriz de demanda'}
                      </Text>
                      {file.error && (
                        <Text size="xs" c="red">{file.error}</Text>
                      )}
                    </div>
                  </Group>
                  <Group gap="xs" wrap="nowrap">
                    <Badge
                      size="sm"
                      variant="light"
                      color={file.status === 'valid' ? 'green' : 'red'}
                      radius="sm"
                    >
                      {file.status === 'valid' ? 'Válido' : 'No válido'}
                    </Badge>
                    <Tooltip label="Quitar de la sesión">
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        size="md"
                        radius="md"
                        onClick={() => onDelete(file.id)}
                        aria-label={`Quitar ${file.name}`}
                      >
                        <Trash2 size={15} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                </Group>
              </div>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
};

export default DataPreview;
