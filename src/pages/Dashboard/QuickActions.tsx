import { useNavigate } from 'react-router-dom';
import { Card, Group, Stack, Text, ThemeIcon, UnstyledButton } from '@mantine/core';
import { ArrowUpRight, Zap } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';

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
    <Card withBorder padding="lg" radius="lg" h="100%">
      <Stack gap="lg">
        <SectionHeader
          title="Acciones Rápidas"
          description="Siguiente paso del flujo de trabajo"
          icon={<Zap size={18} />}
        />
        <Stack gap="xs">
          {actions.map((action) => (
            <UnstyledButton
              key={action.id}
              onClick={() => navigate(action.path)}
              p="sm"
              style={{
                borderRadius: 'var(--mantine-radius-md)',
                border: '1px solid var(--mantine-color-default-border)',
                transition: 'border-color 150ms ease, background-color 150ms ease, transform 150ms ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'color-mix(in srgb, var(--mantine-color-dimmed) 40%, transparent)';
                e.currentTarget.style.backgroundColor = 'var(--mantine-color-default-hover)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--mantine-color-default-border)';
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <Group justify="space-between" wrap="nowrap">
                <Group gap="sm" wrap="nowrap">
                  <ThemeIcon variant="default" radius="md" size="md" className="icon-tile-accent">
                    {action.icon}
                  </ThemeIcon>
                  <Text size="sm" fw={600}>{action.label}</Text>
                </Group>
                <ArrowUpRight size={16} style={{ color: 'var(--mantine-color-dimmed)' }} />
              </Group>
            </UnstyledButton>
          ))}
        </Stack>
      </Stack>
    </Card>
  );
};

export default QuickActions;
