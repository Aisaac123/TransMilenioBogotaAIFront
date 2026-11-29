import { useNavigate } from 'react-router-dom';
import { Card, Group, Stack, Text, ThemeIcon } from '@mantine/core';
import { ArrowUpRight } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';
import { Zap } from 'lucide-react';

interface QuickAction {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
}

interface QuickActionsProps {
  actions: QuickAction[];
}

const QuickActions = ({ actions }: QuickActionsProps) => {
  const navigate = useNavigate();

  return (
    <Card withBorder padding="lg" radius="lg">
      <Stack gap="lg">
        <SectionHeader title="Acciones Rápidas" description="Siguiente paso del flujo de trabajo" icon={<Zap size={18} />} />
        <Group gap="md" grow align="stretch">
          {actions.map((action) => (
            <Card
              key={action.id}
              className="action-card"
              withBorder
              padding="md"
              radius="md"
              onClick={() => navigate(action.path)}
              style={{ cursor: 'pointer', flex: 1 }}
            >
              <Group justify="space-between" wrap="nowrap">
                <Group gap="sm" wrap="nowrap">
                  <ThemeIcon variant="default" radius="md" size="lg">
                    {action.icon}
                  </ThemeIcon>
                  <Text size="sm" fw={600}>{action.label}</Text>
                </Group>
                <ArrowUpRight size={16} style={{ color: 'var(--mantine-color-dimmed)' }} />
              </Group>
            </Card>
          ))}
        </Group>
      </Stack>
    </Card>
  );
};

export default QuickActions;
