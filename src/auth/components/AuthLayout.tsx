import type { ReactNode } from 'react';
import { Anchor, Card, Center, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router-dom';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export const AuthLayout = ({ title, subtitle, children, footer }: AuthLayoutProps) => {
  return (
    <Center mih="100vh" p="md">
      <Card w={420} maw="100%" shadow="sm" padding="xl" radius="lg" withBorder>
        <Stack gap="lg">
          <Stack gap={4} ta="center">
            <Title order={2}>{title}</Title>
            <Text size="sm" c="dimmed">
              {subtitle}
            </Text>
          </Stack>
          {children}
          <Text size="sm" ta="center" c="dimmed">
            {footer}
          </Text>
        </Stack>
      </Card>
    </Center>
  );
};

export const AuthFooterLink = ({ to, label }: { to: string; label: string }) => (
  <Anchor component={Link} to={to} fw={600}>
    {label}
  </Anchor>
);
