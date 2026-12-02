import { useCallback, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { mapsApi } from '../services/api/mapsApi';
import { useMapJob } from './useMapJob';

/**
 * Export completo del dataset por job (Fase 4, §5.3): encola el job
 * ``export``, hace polling vía ``useMapJob`` y descarga el ZIP cuando
 * el usuario lo pide (el artefacto queda disponible tras ``completed``).
 */
export const useMapExport = (datasetId: string | null) => {
  const [jobId, setJobId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const { job, error, cancel } = useMapJob(jobId);

  const start = useCallback(async () => {
    if (!datasetId) return;
    setIsStarting(true);
    try {
      const created = await mapsApi.createExportJob(datasetId);
      setJobId(created.job_id);
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al encolar la exportación',
      });
    } finally {
      setIsStarting(false);
    }
  }, [datasetId]);

  const download = useCallback(async (filename: string) => {
    if (!jobId) return;
    try {
      const blob = await mapsApi.downloadJobArtifact(jobId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      notifications.show({
        color: 'red',
        message: err instanceof Error ? err.message : 'Error al descargar el export',
      });
    }
  }, [jobId]);

  const reset = useCallback(() => {
    setJobId(null);
  }, []);

  return { job, jobId, error, isStarting, start, download, cancel, reset };
};
