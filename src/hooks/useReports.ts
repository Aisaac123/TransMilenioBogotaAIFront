import { useState, useCallback } from 'react';
import type { ReportRequest } from '../services/types/reports.types';
import { reportsApi } from '../services/api/reportsApi';

export type ReportFormat = 'pdf' | 'excel' | 'html';

export const useReports = () => {
  // F-11: estado por formato — antes un solo isGenerating deshabilitaba
  // los 3 botones aunque solo uno estuviera generando.
  const [generatingFormat, setGeneratingFormat] = useState<ReportFormat | null>(null);

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const run = useCallback(
    async (format: ReportFormat, executionId: string, request: () => Promise<Blob>) => {
      setGeneratingFormat(format);
      try {
        const blob = await request();
        downloadBlob(blob, `${executionId}_report.${format === 'excel' ? 'xlsx' : format}`);
        return { success: true };
      } finally {
        setGeneratingFormat(null);
      }
    },
    []
  );

  const generatePDF = useCallback(
    (executionId: string, options?: ReportRequest['options']) =>
      run('pdf', executionId, () =>
        reportsApi.generatePdfReport({ execution_id: executionId, options })),
    [run]
  );

  const generateExcel = useCallback(
    (executionId: string, options?: ReportRequest['options']) =>
      run('excel', executionId, () =>
        reportsApi.generateExcelReport({ execution_id: executionId, options })),
    [run]
  );

  const generateHTML = useCallback(
    (executionId: string, options?: ReportRequest['options']) =>
      run('html', executionId, () =>
        reportsApi.generateHtmlReport({ execution_id: executionId, options })),
    [run]
  );

  return { generatingFormat, generatePDF, generateExcel, generateHTML };
};
