import { Badge, Button, Card, Center, Stack, Table, Text } from '@mantine/core';
import { FileText } from 'lucide-react';
import type { UploadedFile } from '../../hooks/useDataManagement';
import SectionHeader from '../../components/ui/SectionHeader';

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
    <Card withBorder padding="lg" radius="lg">
      <Stack gap="lg">
        <SectionHeader title="Archivos Cargados" icon={<FileText size={18} />} />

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
                  <Table.Td fw={600} ff="monospace">{file.name}</Table.Td>
                  <Table.Td>
                    <Badge variant="light" color="gray">
                      {file.type === 'gtfs' ? 'GTFS' : 'Demanda'}
                    </Badge>
                  </Table.Td>
                  <Table.Td>{formatFileSize(file.size)}</Table.Td>
                  <Table.Td>
                    <Badge color={STATUS_COLOR[file.status]} variant="light">
                      {STATUS_LABEL[file.status]}
                    </Badge>
                  </Table.Td>
                  <Table.Td>
                    <Button size="compact-sm" variant="subtle" color="red" onClick={() => onDelete(file.id)}>
                      Eliminar
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Stack>
    </Card>
  );
};

export default DataPreview;
