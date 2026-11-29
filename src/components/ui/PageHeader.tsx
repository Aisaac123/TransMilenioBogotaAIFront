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
    pb="lg"
    style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}
  >
    <Stack gap={6}>
      <Text
        size="xs"
        fw={700}
        tt="uppercase"
        c="dimmed"
        style={{ letterSpacing: '0.14em' }}
      >
        TransMind DSS
      </Text>
      <Title
        order={2}
        ff="Space Grotesk, Inter, sans-serif"
        style={{ letterSpacing: '-0.025em', lineHeight: 1.1 }}
      >
        {title}
      </Title>
      {description && (
        <Text c="dimmed" size="sm" maw={560}>
          {description}
        </Text>
      )}
    </Stack>
    {actions}
  </Group>
);

export default PageHeader;
