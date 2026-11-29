import type { ReactNode } from 'react';
import { Stack, Text, Title } from '@mantine/core';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

const PageHeader = ({ title, description, actions }: PageHeaderProps) => (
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
    {actions}
  </Stack>
);

export default PageHeader;
