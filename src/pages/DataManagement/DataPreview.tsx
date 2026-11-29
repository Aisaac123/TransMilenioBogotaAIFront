import { Button, Card, Center, Group, Table, Text, ThemeIcon } from '@mantine/core';
import { FileText } from 'lucide-react';
import type { UploadedFile } from '../../hooks/useDataManagement';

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

const DataPreview = ({ files, onDelete }: DataPreviewProps) => {
  return (
    <Card withBorder padding="lg" radius="md">
      <Group gap="sm" mb="md">
        <ThemeIcon variant="light" size="lg" radius="md">
          <FileText size={18} />
        </ThemeIcon>
        <Text fw={700} size="lg">Archivos Cargados</Text>
      </Group>

      {files.length === 0 ? (
        <Center py="xl">
          <Text c="dimmed" size="sm">No hay archivos cargados</Text>
        </Center>
      ) : (
        <Table striped highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Nombre</Table.Th>
              <Table.Th>Tipo</Table.Th>
              <Table.Th>Tamaño</Table.Th>
              <Table.Th>Estado</Table.Th>
              <Table.Th>Acciones</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {files.map((file) => (
              <Table.Tr key={file.id}>
                <Table.Td fw={600}>{file.name}</Table.Td>
                <Table.Td>{file.type === 'gtfs' ? 'GTFS' : 'Demanda'}</Table.Td>
                <Table.Td>{formatFileSize(file.size)}</Table.Td>
                <Table.Td>
                  <Text
                    component="span"
                    size="xs"
                    fw={700}
                    c={`${STATUS_COLOR[file.status]}.7`}
                    style={{ textTransform: 'uppercase' }}
                  >
                    {STATUS_LABEL[file.status]}
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Button size="compact-sm" variant="light" color="red" onClick={() => onDelete(file.id)}>
                    Eliminar
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </Card>
  );
};

export default DataPreview;
