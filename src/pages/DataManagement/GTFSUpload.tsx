import { useRef, useState } from 'react';
import { Button, Card, Stack, Text, ThemeIcon } from '@mantine/core';
import { Upload } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';

interface GTFSUploadProps {
  onUpload: (file: File) => void;
  isUploading: boolean;
  accept?: string;
  title?: string;
  description?: string;
}

const GTFSUpload = ({ onUpload, isUploading, accept, title = 'Cargar Archivos', description = 'Formatos: .zip, .txt, .kmz, ...' }: GTFSUploadProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onUpload(file);
  };

  return (
    <Card withBorder padding="lg" radius="lg">
      <Stack gap="lg">
        <SectionHeader title={title} icon={<Upload size={18} />} />

        <div
          className="dropzone"
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (!isUploading) handleFiles(e.dataTransfer.files);
          }}
          style={{
            border: `1.5px dashed ${isDragging ? 'var(--mantine-color-text)' : 'var(--mantine-color-default-border)'}`,
            borderRadius: 'var(--mantine-radius-lg)',
            padding: 'var(--mantine-spacing-xl)',
            textAlign: 'center',
            backgroundColor: isDragging ? 'var(--mantine-color-default-hover)' : 'transparent',
          }}
        >
          <Stack align="center" gap="sm">
            <ThemeIcon
              variant="default"
              size={56}
              radius="xl"
              style={{ border: '1px solid var(--mantine-color-default-border)' }}
            >
              <Upload size={24} />
            </ThemeIcon>
            <Text fw={600}>Arrastra tu archivo aquí o haz clic para seleccionar</Text>
            <Text size="xs" c="dimmed">{description}</Text>
            <Button
              loading={isUploading}
              onClick={() => inputRef.current?.click()}
              mt="xs"
            >
              {isUploading ? 'Subiendo...' : 'Seleccionar Archivo'}
            </Button>
            <input
              ref={inputRef}
              type="file"
              multiple={!accept}
              accept={accept}
              onChange={(e) => handleFiles(e.currentTarget.files)}
              disabled={isUploading}
              style={{ display: 'none' }}
            />
          </Stack>
        </div>
      </Stack>
    </Card>
  );
};

export default GTFSUpload;
