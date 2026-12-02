import { useCallback, useEffect, useState } from 'react';

export interface UploadedFile {
  id: string;
  name: string;
  size: number;
  type: 'gtfs' | 'demand';
  uploadedAt: string;
  status: 'valid' | 'invalid';
  /** Motivo del rechazo cuando status === 'invalid'. */
  error?: string;
}

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

const ALLOWED_EXTENSIONS: Record<UploadedFile['type'], string[]> = {
  gtfs: ['.zip'],
  demand: ['.csv', '.xlsx'],
};

const extensionOf = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
};

/**
 * Verificación local de archivos de datos. Los archivos NO se envían al
 * servidor: el motor usa el dataset GTFS/demanda ya cargado en él. Esta
 * página solo valida formato y tamaño para que el usuario verifique sus
 * archivos antes de pedir una recarga del dataset al equipo.
 */
export const useDataManagement = () => {
  // F-13: la "verificación" solo guarda metadatos — persistirla en
  // sessionStorage evita que se pierda al cambiar de página dentro de la
  // sesión (los File objects no se pueden persistir ni hacen falta).
  const [files, setFiles] = useState<UploadedFile[]>(() => {
    try {
      const raw = sessionStorage.getItem('data_management_files');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem('data_management_files', JSON.stringify(files));
    } catch {
      // sessionStorage lleno/bloqueado: la verificación sigue en memoria.
    }
  }, [files]);

  const uploadFile = useCallback(async (file: File, type: UploadedFile['type']) => {
    const ext = extensionOf(file.name);
    const allowed = ALLOWED_EXTENSIONS[type];

    let error: string | undefined;
    if (!allowed.includes(ext)) {
      error = `Formato no admitido (${ext || 'sin extensión'}). Usa: ${allowed.join(', ')}`;
    } else if (file.size > MAX_FILE_SIZE) {
      error = 'El archivo supera el máximo de 50 MB';
    } else if (file.size === 0) {
      error = 'El archivo está vacío';
    }

    const newFile: UploadedFile = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      size: file.size,
      type,
      uploadedAt: new Date().toISOString(),
      status: error ? 'invalid' : 'valid',
      error,
    };

    setFiles((prev) => [...prev.filter((f) => f.name !== file.name), newFile]);
  }, []);

  const deleteFile = useCallback((fileId: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  }, []);

  return { files, uploadFile, deleteFile };
};
