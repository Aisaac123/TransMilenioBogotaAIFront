import type { ReactNode } from 'react';
import { Group, Stack, Text, Title } from '@mantine/core';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

const PageHeader = ({ title, description, actions }: PageHeaderProps) => (
  <Group
    justify="space-between"
    align="flex-end"
    wrap="wrap"
    gap="md"
    pb="md"
    style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}
  >
    <Stack gap={4}>
      <Title
        order={2}
        ff="Space Grotesk, Inter, sans-serif"
        style={{ letterSpacing: '-0.02em' }}
      >
        {title}
      </Title>
      {description && (
        <Text c="dimmed" size="sm">
          {description}
        </Text>
      )}
    </Stack>
    {actions}
  </Group>
);

export default PageHeader;
