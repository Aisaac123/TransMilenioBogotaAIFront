import { Alert, Card, List, Stack } from '@mantine/core';
import { CheckCircle2, ShieldCheck, TriangleAlert } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';

interface ValidationReportProps {
  isValid: boolean;
  errors?: string[];
  warnings?: string[];
}

const ValidationReport = ({ isValid, errors = [], warnings = [] }: ValidationReportProps) => {
  const isClean = isValid && errors.length === 0 && warnings.length === 0;

  return (
    <Card withBorder padding="lg" radius="lg" className="section-card">
      <Stack gap="lg">
        <SectionHeader title="Reporte de Validación" description="Estado de los archivos en esta sesión" icon={<ShieldCheck size={18} />} />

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
