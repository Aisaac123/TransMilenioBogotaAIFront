import type { ReactNode } from 'react';
import { Anchor, Box, Card, Center, Group, SimpleGrid, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { Link } from 'react-router-dom';
import { BarChart3, Database, Route, Settings, TrendingUp } from 'lucide-react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

const features = [
  { icon: <Route size={16} />, label: 'Optimización de rutas', detail: 'Algoritmos genéticos' },
  { icon: <BarChart3 size={16} />, label: 'Análisis multi-criterio', detail: 'Escenarios comparables' },
  { icon: <Database size={16} />, label: 'Datos GTFS', detail: 'TransMilenio real' },
  { icon: <TrendingUp size={16} />, label: 'KPIs en vivo', detail: 'Cobertura y equidad' },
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
      position: 'relative',
      overflow: 'hidden',
      background:
        'radial-gradient(38rem 26rem at 15% -5%, rgba(255,255,255,0.09), transparent 60%), radial-gradient(30rem 22rem at 90% 110%, rgba(255,255,255,0.05), transparent 60%), linear-gradient(165deg, #1c1c21 0%, #0a0a0d 65%)',
      borderRight: '1px solid var(--mantine-color-default-border)',
    }}
  >
    {/* Grilla técnica de fondo */}
    <div
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
        backgroundSize: '44px 44px',
        maskImage: 'radial-gradient(ellipse 90% 70% at 30% 20%, black 20%, transparent 75%)',
        WebkitMaskImage: 'radial-gradient(ellipse 90% 70% at 30% 20%, black 20%, transparent 75%)',
      }}
    />

    <Group gap="sm" style={{ position: 'relative' }}>
      <ThemeIcon variant="light" radius="md" size="lg">
        <Settings size={18} />
      </ThemeIcon>
      <Text fw={800} size="lg" ff="Space Grotesk, Inter, sans-serif" c="white">
        TransMind DSS
      </Text>
    </Group>

    <Stack gap="xl" maw={460} style={{ position: 'relative' }}>
      <Stack gap="md">
        <Text
          size="xs"
          c="dimmed"
          fw={700}
          tt="uppercase"
          style={{ letterSpacing: '0.14em' }}
        >
          Sistema de Soporte a Decisiones
        </Text>
        <Title
          order={1}
          c="white"
          ff="Space Grotesk, Inter, sans-serif"
          style={{ letterSpacing: '-0.03em', lineHeight: 1.08 }}
        >
          Ingeniería de rutas para el transporte público de Bogotá
        </Title>
        <Text c="dimmed" size="lg" lh={1.6}>
          Optimiza la red de TransMilenio con algoritmos genéticos,
          análisis de demanda real y métricas de equidad y eficiencia.
        </Text>
      </Stack>

      <SimpleGrid cols={2} spacing="sm">
        {features.map((f) => (
          <Box
            key={f.label}
            p="sm"
            style={{
              borderRadius: 'var(--mantine-radius-md)',
              border: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.03)',
            }}
          >
            <Group gap={8} wrap="nowrap" mb={4}>
              <ThemeIcon variant="default" radius="sm" size="sm" c="gray.3">
                {f.icon}
              </ThemeIcon>
              <Text size="sm" fw={600} c="white">
                {f.label}
              </Text>
            </Group>
            <Text size="xs" c="dimmed">
              {f.detail}
            </Text>
          </Box>
        ))}
      </SimpleGrid>
    </Stack>

    <Text size="xs" c="dimmed" style={{ position: 'relative' }}>
      © {new Date().getFullYear()} TransMind DSS · Proyecto de grado
    </Text>
  </Box>
);

export const AuthLayout = ({ title, subtitle, children, footer }: AuthLayoutProps) => {
  return (
    <Group align="stretch" gap={0} mih="100vh" wrap="nowrap">
      <BrandPanel />
      <Center style={{ flex: 1, position: 'relative' }} p="md">
        {/* Brillo ambiental detrás de la tarjeta */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            width: 560,
            height: 560,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, color-mix(in srgb, var(--mantine-color-text) 5%, transparent), transparent 65%)',
            pointerEvents: 'none',
          }}
        />
        <Card
          w={430}
          maw="100%"
          shadow="xl"
          padding="xl"
          radius="xl"
          withBorder
          style={{ position: 'relative' }}
        >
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
            <Text component="div" size="sm" ta="center" c="dimmed">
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
