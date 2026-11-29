import { Alert, Card, Group, List, Stack, Text, ThemeIcon } from '@mantine/core';
import { CheckCircle2, ShieldCheck, TriangleAlert } from 'lucide-react';

interface ValidationReportProps {
  isValid: boolean;
  errors?: string[];
  warnings?: string[];
}

const ValidationReport = ({ isValid, errors = [], warnings = [] }: ValidationReportProps) => {
  const isClean = isValid && errors.length === 0 && warnings.length === 0;

  return (
    <Card withBorder padding="lg" radius="md">
      <Stack gap="md">
        <Group gap="sm">
          <ThemeIcon variant="light" size="lg" radius="md">
            <ShieldCheck size={18} />
          </ThemeIcon>
          <Text fw={700} size="lg">Reporte de Validación</Text>
        </Group>

        {isClean ? (
          <Alert color="green" variant="light" icon={<CheckCircle2 size={18} />} title="Validación exitosa">
            Todos los archivos son válidos
          </Alert>
        ) : (
          <Stack gap="sm">
            {errors.length > 0 && (
              <Alert color="red" variant="light" icon={<TriangleAlert size={18} />} title="Errores">
                <List size="sm" spacing={4}>
                  {errors.map((error, index) => (
                    <List.Item key={index}>{error}</List.Item>
                  ))}
                </List>
              </Alert>
            )}
            {warnings.length > 0 && (
              <Alert color="yellow" variant="light" icon={<TriangleAlert size={18} />} title="Advertencias">
                <List size="sm" spacing={4}>
                  {warnings.map((warning, index) => (
                    <List.Item key={index}>{warning}</List.Item>
                  ))}
                </List>
              </Alert>
            )}
          </Stack>
        )}
      </Stack>
    </Card>
  );
};

export default ValidationReport;
