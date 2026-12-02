import { useRef, useState } from 'react';
import { Button, Card, Group, Stack, Text, ThemeIcon } from '@mantine/core';
import { FileArchive, FileSearch, FileSpreadsheet } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';

interface GTFSUploadProps {
  onUpload: (file: File) => void;
  accept?: string;
  title?: string;
  description?: string;
}

const EXTENSION_CHIPS: Record<string, string[]> = {
  '.zip': ['.zip'],
  '.csv,.xlsx': ['.csv', '.xlsx'],
};

const GTFSUpload = ({ onUpload, accept, title = 'Cargar Archivos', description = 'Formatos: .zip' }: GTFSUploadProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const isDemand = accept === '.csv,.xlsx';
  const chips = EXTENSION_CHIPS[accept ?? ''] ?? ['.zip', '.txt', '.kmz'];

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onUpload(file);
  };

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <SectionHeader
          title={title}
          description={description}
          icon={isDemand ? <FileSpreadsheet size={18} /> : <FileArchive size={18} />}
        />

        <div
          className={`dropzone${isDragging ? ' dropzone-active' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          style={{
            border: '1.5px dashed var(--mantine-color-default-border)',
            borderRadius: 'var(--mantine-radius-lg)',
            padding: 'var(--mantine-spacing-xl)',
            textAlign: 'center',
            cursor: 'pointer',
          }}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
        >
          <Stack align="center" gap="sm">
            <ThemeIcon
              variant="default"
              size={56}
              radius="xl"
              className="icon-tile-accent"
            >
              <FileSearch size={24} />
            </ThemeIcon>
            <div>
              <Text fw={600} size="sm">
                {isDragging ? 'Suelta el archivo aquí' : 'Arrastra tu archivo o haz clic para verificarlo'}
              </Text>
              <Text size="xs" c="dimmed" mt={2}>
                {isDemand ? 'CSV o XLSX · máx. 50MB' : 'GTFS en .zip · máx. 50MB'}
              </Text>
            </div>
            <Button
              onClick={(e) => { e.stopPropagation(); inputRef.current?.click(); }}
              mt="xs"
              size="sm"
              variant={isDragging ? 'filled' : 'default'}
            >
              Seleccionar archivo
            </Button>
            <Group gap={6} justify="center" mt={4}>
              {chips.map((ext) => (
                <span
                  key={ext}
                  className="status-chip"
                  style={{ textTransform: 'none', letterSpacing: 0 }}
                >
                  {ext}
                </span>
              ))}
            </Group>
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              onChange={(e) => handleFiles(e.currentTarget.files)}
              style={{ display: 'none' }}
            />
          </Stack>
        </div>
      </Stack>
    </Card>
  );
};

export default GTFSUpload;
