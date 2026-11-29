import type { ReactNode } from 'react';
import { Group, Stack, Text, ThemeIcon } from '@mantine/core';

interface SectionHeaderProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

const SectionHeader = ({ title, description, icon, action }: SectionHeaderProps) => (
  <Group justify="space-between" align="flex-start" wrap="nowrap" gap="md">
    <Group gap="sm" wrap="nowrap" align="center">
      {icon && (
        <ThemeIcon
          variant="default"
          radius="md"
          size="lg"
          style={{ border: '1px solid var(--mantine-color-default-border)' }}
        >
          {icon}
        </ThemeIcon>
      )}
      <Stack gap={2}>
        <Text
          fw={700}
          size="md"
          ff="Space Grotesk, Inter, sans-serif"
          style={{ letterSpacing: '-0.01em', lineHeight: 1.2 }}
        >
          {title}
        </Text>
        {description && (
          <Text size="xs" c="dimmed">
            {description}
          </Text>
        )}
      </Stack>
    </Group>
    {action}
  </Group>
);

export default SectionHeader;
