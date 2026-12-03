/** Metadatos de presentación de datasets de mapas (estado y origen). */

export const STATUS_META: Record<string, { label: string; color: string }> = {
  draft: { label: 'Borrador', color: 'gray' },
  active: { label: 'Activo', color: 'green' },
  frozen: { label: 'Congelado', color: 'blue' },
  archived: { label: 'Archivado', color: 'orange' },
};

export const SOURCE_LABELS: Record<string, string> = {
  manual: 'Manual',
  etl_import: 'Import ETL',
  duplicate: 'Duplicado',
  upload: 'Upload',
};
