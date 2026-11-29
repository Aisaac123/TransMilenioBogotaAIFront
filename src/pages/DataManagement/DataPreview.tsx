import { ActionIcon, Badge, Card, Group, Stack, Text, ThemeIcon, Tooltip } from '@mantine/core';
import { Database, FileSpreadsheet, FileText, Trash2 } from 'lucide-react';
import type { UploadedFile } from '../../hooks/useDataManagement';
import SectionHeader from '../../components/ui/SectionHeader';
import EmptyState from '../../components/ui/EmptyState';

interface DataPreviewProps {
  files: UploadedFile[];
  onDelete: (fileId: string) => void;
}

const STATUS_COLOR: Record<UploadedFile['status'], string> = {
  valid: 'green',
  invalid: 'red',
  validating: 'yellow',
};

const STATUS_LABEL: Record<UploadedFile['status'], string> = {
  valid: 'Válido',
  invalid: 'Inválido',
  validating: 'Validando...',
};

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Math.round(bytes / Math.pow(k, i) * 100) / 100} ${sizes[i]}`;
};

const fileIcon = (type: UploadedFile['type']) =>
  type === 'gtfs' ? <Database size={16} /> : <FileSpreadsheet size={16} />;

const DataPreview = ({ files, onDelete }: DataPreviewProps) => {
  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <SectionHeader
          title="Archivos Cargados"
          description={files.length > 0 ? `${files.length} archivo${files.length === 1 ? '' : 's'} en la sesión` : undefined}
          icon={<FileText size={18} />}
        />

        {files.length === 0 ? (
          <EmptyState
            icon={<FileText size={22} />}
            title="Sin archivos cargados"
            description="Sube los datos GTFS y la matriz de demanda para comenzar."
          />
        ) : (
          <Stack gap="xs">
            {files.map((file) => (
              <div key={file.id} className="file-row" style={{ padding: '10px 14px' }}>
                <Group justify="space-between" wrap="nowrap" gap="sm">
                  <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                    <ThemeIcon variant="default" radius="md" size="md" className="icon-tile-accent">
                      {fileIcon(file.type)}
                    </ThemeIcon>
                    <div style={{ minWidth: 0 }}>
                      <Text size="sm" fw={600} ff="monospace" truncate>
                        {file.name}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {formatFileSize(file.size)} · {file.type === 'gtfs' ? 'GTFS' : 'Matriz de demanda'}
                      </Text>
                    </div>
                  </Group>
                  <Group gap="xs" wrap="nowrap">
                    <Badge
                      size="sm"
                      variant="light"
                      color={STATUS_COLOR[file.status]}
                      radius="sm"
                    >
                      {STATUS_LABEL[file.status]}
                    </Badge>
                    <Tooltip label="Eliminar archivo">
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        size="md"
                        radius="md"
                        onClick={() => onDelete(file.id)}
                        aria-label={`Eliminar ${file.name}`}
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
