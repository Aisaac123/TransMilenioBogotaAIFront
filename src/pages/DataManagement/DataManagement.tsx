import { useDataManagement } from '../../hooks/useDataManagement';
import { Stack, Text, Title } from '@mantine/core';
import GTFSUpload from './GTFSUpload';
import DataPreview from './DataPreview';
import ValidationReport from './ValidationReport';

const DataManagement = () => {
  const { files, isUploading, uploadFile, deleteFile } = useDataManagement();

  const hasValidFiles = files.some(f => f.status === 'valid');
  const hasInvalidFiles = files.some(f => f.status === 'invalid');

  return (
    <Stack gap="xl">
      <div>
        <Title order={2}>Gestión de Datos</Title>
        <Text c="dimmed" size="sm">
          Carga y valida archivos GTFS y matrices de demanda
        </Text>
      </div>

      <GTFSUpload
        onUpload={(file) => uploadFile(file, 'gtfs')}
        isUploading={isUploading}
        title="Cargar Datos GTFS"
      />
      <GTFSUpload
        onUpload={(file) => uploadFile(file, 'demand')}
        isUploading={isUploading}
        title="Cargar Matriz de Demanda"
        description="Formato: .csv, .xlsx (máx. 50MB)"
        accept=".csv,.xlsx"
      />
      <DataPreview files={files} onDelete={deleteFile} />
      <ValidationReport
        isValid={hasValidFiles && !hasInvalidFiles}
        errors={hasInvalidFiles ? ['Algunos archivos tienen errores de validación'] : []}
        warnings={files.length === 0 ? ['No hay archivos cargados'] : []}
      />
    </Stack>
  );
};

export default DataManagement;
