import type { ReactNode } from 'react';
import { Anchor, Box, Card, Center, Group, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { Link } from 'react-router-dom';
import { BarChart3, Database, Route, Settings, TrendingUp } from 'lucide-react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

const features = [
  { icon: <Route size={18} />, label: 'Optimización de rutas con algoritmos genéticos' },
  { icon: <BarChart3 size={18} />, label: 'Análisis multi-criterio de escenarios' },
  { icon: <Database size={18} />, label: 'Integración con datos GTFS de TransMilenio' },
  { icon: <TrendingUp size={18} />, label: 'KPIs de cobertura, equidad y eficiencia' },
];

const BrandPanel = () => (
  <Box
    visibleFrom="md"
    w="46%"
    mih="100vh"
    p="xl"
    style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      background:
        'radial-gradient(40rem 24rem at 20% 0%, rgba(255,255,255,0.08), transparent 60%), linear-gradient(160deg, #18181b 0%, #09090b 70%)',
      borderRight: '1px solid var(--mantine-color-default-border)',
    }}
  >
    <Group gap="sm">
      <ThemeIcon variant="light" radius="md" size="lg">
        <Settings size={18} />
      </ThemeIcon>
      <Text fw={800} size="lg" ff="Space Grotesk, Inter, sans-serif" c="white">
        TransMind DSS
      </Text>
    </Group>

    <Stack gap="xl" maw={420}>
      <Title order={1} c="white" ff="Space Grotesk, Inter, sans-serif" style={{ letterSpacing: '-0.03em', lineHeight: 1.1 }}>
        Ingeniería de rutas para el transporte público de Bogotá
      </Title>
      <Text c="dimmed" size="lg">
        Sistema de soporte a la decisión que optimiza la red de TransMilenio
        con algoritmos genéticos y análisis de demanda real.
      </Text>
      <Stack gap="md">
        {features.map((f) => (
          <Group key={f.label} gap="sm" wrap="nowrap">
            <ThemeIcon variant="default" radius="md" size="md" c="gray.3">
              {f.icon}
            </ThemeIcon>
            <Text size="sm" c="gray.4">
              {f.label}
            </Text>
          </Group>
        ))}
      </Stack>
    </Stack>

    <Text size="xs" c="dimmed">
      © {new Date().getFullYear()} TransMind DSS · Proyecto de grado
    </Text>
  </Box>
);

export const AuthLayout = ({ title, subtitle, children, footer }: AuthLayoutProps) => {
  return (
    <Group align="stretch" gap={0} mih="100vh" wrap="nowrap">
      <BrandPanel />
      <Center style={{ flex: 1 }} p="md">
        <Card w={430} maw="100%" shadow="xl" padding="xl" radius="xl" withBorder>
          <Stack gap="lg">
            <Stack gap={6} ta="center">
              <Title order={2} ff="Space Grotesk, Inter, sans-serif">
                {title}
              </Title>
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
    </Group>
  );
};

export const AuthFooterLink = ({ to, label }: { to: string; label: string }) => (
  <Anchor component={Link} to={to} fw={600}>
    {label}
  </Anchor>
);
