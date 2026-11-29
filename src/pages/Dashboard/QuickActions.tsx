import { useNavigate } from 'react-router-dom';
import { Button, Card, Group, Stack, Text } from '@mantine/core';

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
    <Card withBorder padding="lg" radius="md">
      <Stack gap="md">
        <Text fw={700} size="lg">Acciones Rápidas</Text>
        <Group gap="md" grow>
          {actions.map((action) => (
            <Button
              key={action.id}
              variant="light"
              size="lg"
              leftSection={action.icon}
              onClick={() => navigate(action.path)}
              justify="flex-start"
            >
              {action.label}
            </Button>
          ))}
        </Group>
      </Stack>
    </Card>
  );
};

export default QuickActions;
