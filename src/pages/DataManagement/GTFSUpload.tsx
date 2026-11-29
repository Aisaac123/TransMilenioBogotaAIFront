import { useRef, useState } from 'react';
import { Button, Card, Group, Stack, Text, ThemeIcon } from '@mantine/core';
import { Upload } from 'lucide-react';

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
    <Card withBorder padding="lg" radius="md">
      <Stack gap="md">
        <Group gap="sm">
          <ThemeIcon variant="light" size="lg" radius="md">
            <Upload size={18} />
          </ThemeIcon>
          <Text fw={700} size="lg">{title}</Text>
        </Group>

        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (!isUploading) handleFiles(e.dataTransfer.files);
          }}
          style={{
            border: `2px dashed ${isDragging ? 'var(--mantine-primary-color-filled)' : 'var(--mantine-color-default-border)'}`,
            borderRadius: 'var(--mantine-radius-md)',
            padding: 'var(--mantine-spacing-xl)',
            textAlign: 'center',
            transition: 'border-color 150ms ease',
            backgroundColor: isDragging ? 'var(--mantine-color-default-hover)' : undefined,
          }}
        >
          <Stack align="center" gap="sm">
            <ThemeIcon variant="light" size={56} radius="xl">
              <Upload size={26} />
            </ThemeIcon>
            <Text fw={600}>Arrastra tu archivo aquí o haz clic para seleccionar</Text>
            <Text size="sm" c="dimmed">{description}</Text>
            <Button
              loading={isUploading}
              onClick={() => inputRef.current?.click()}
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
