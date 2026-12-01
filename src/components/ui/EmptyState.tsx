import type { ReactNode } from 'react';
import { Stack, Text } from '@mantine/core';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
}

const EmptyState = ({ icon, title, description }: EmptyStateProps) => (
  <div className="empty-state">
    <div className="empty-state-icon">{icon}</div>
    <Stack gap={2} align="center">
      <Text size="sm" fw={600}>{title}</Text>
      {description && (
        <Text size="xs" c="dimmed" maw={280}>
          {description}
        </Text>
      )}
    </Stack>
  </div>
);

export default EmptyState;
