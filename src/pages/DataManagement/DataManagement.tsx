import { useDataManagement } from '../../hooks/useDataManagement';
import { Alert, SimpleGrid, Stack } from '@mantine/core';
import { Info } from 'lucide-react';
import GTFSUpload from './GTFSUpload';
import DataPreview from './DataPreview';
import ValidationReport from './ValidationReport';
import PageHeader from '../../components/ui/PageHeader';

const DataManagement = () => {
  const { files, uploadFile, deleteFile } = useDataManagement();

  const invalidFiles = files.filter((f) => f.status === 'invalid');
  const allValid = files.length > 0 && invalidFiles.length === 0;

  return (
    <Stack gap="xl">
      <PageHeader
        title="Gestión de Datos"
        description="Verifica formato y tamaño de los archivos GTFS y de demanda"
      />

      <Alert color="blue" variant="light" icon={<Info size={18} />}>
        El motor de optimización usa el dataset GTFS y la matriz de demanda ya cargados en el
        servidor. Esta página verifica tus archivos localmente (formato y tamaño, máx. 50 MB);
        para cambiar el dataset activo contacta al administrador del sistema.
      </Alert>

      <SimpleGrid cols={{ base: 1, lg: 2 }}>
        <GTFSUpload
          onUpload={(file) => uploadFile(file, 'gtfs')}
          title="Datos GTFS"
          description="Red GTFS comprimida en .zip (stops, routes, shapes…)"
          accept=".zip"
        />
        <GTFSUpload
          onUpload={(file) => uploadFile(file, 'demand')}
          title="Matriz de Demanda"
          description="Demanda por parada en .csv o .xlsx (máx. 50MB)"
          accept=".csv,.xlsx"
        />
      </SimpleGrid>

      <DataPreview files={files} onDelete={deleteFile} />

      <ValidationReport
        isValid={allValid}
        errors={invalidFiles.map((f) => `${f.name}: ${f.error ?? 'archivo no válido'}`)}
        warnings={
          files.length === 0
            ? ['No hay archivos en esta sesión']
            : allValid
              ? ['Verificación local superada — estos archivos no se envían al servidor']
              : []
        }
      />
    </Stack>
  );
};

export default DataManagement;
