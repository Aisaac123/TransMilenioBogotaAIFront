import { useDataManagement } from '../../hooks/useDataManagement';
import { SimpleGrid, Stack } from '@mantine/core';
import GTFSUpload from './GTFSUpload';
import DataPreview from './DataPreview';
import ValidationReport from './ValidationReport';
import PageHeader from '../../components/ui/PageHeader';

const DataManagement = () => {
  const { files, isUploading, uploadFile, deleteFile } = useDataManagement();

  const hasValidFiles = files.some(f => f.status === 'valid');
  const hasInvalidFiles = files.some(f => f.status === 'invalid');

  return (
    <Stack gap="xl">
      <PageHeader
        title="Gestión de Datos"
        description="Carga y valida archivos GTFS y matrices de demanda"
      />

      <SimpleGrid cols={{ base: 1, lg: 2 }}>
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
      </SimpleGrid>
      <DataPreview files={files} onDelete={deleteFile} />
      <ValidationReport
        isValid={hasValidFiles && !hasInvalidFiles}
        errors={hasInvalidFiles ? ['Algunos archivos tienen errores de validación'] : []}
        warnings={
          files.length === 0
            ? ['No hay archivos cargados']
            : ['Vista previa local: la validación real de los datos ocurre en el backend al iniciar la optimización']
        }
      />
    </Stack>
  );
};

export default DataManagement;
