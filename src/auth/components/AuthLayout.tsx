import type { ReactNode } from 'react';
import { Anchor, Box, Card, Center, Group, SimpleGrid, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { Link } from 'react-router-dom';
import { BarChart3, Database, Route, TrendingUp } from 'lucide-react';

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

/** Decoración: trazado de ruta estilo mapa, puramente estética */
const RouteDecoration = () => (
  <svg
    aria-hidden
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.5 }}
    viewBox="0 0 600 800"
    preserveAspectRatio="xMidYMid slice"
    fill="none"
  >
    <path
      d="M-40 620 C 120 560, 180 700, 320 640 S 520 480, 660 420"
      stroke="rgba(255,255,255,0.10)"
      strokeWidth="1.5"
      strokeDasharray="4 6"
    />
    <path
      d="M-40 180 C 140 240, 260 120, 420 190 S 580 320, 660 280"
      stroke="rgba(255,255,255,0.07)"
      strokeWidth="1.5"
      strokeDasharray="4 6"
    />
    {[
      [120, 620], [320, 640], [520, 480],
      [140, 240], [420, 190], [580, 320],
    ].map(([cx, cy], i) => (
      <g key={i}>
        <circle cx={cx} cy={cy} r="5" fill="#0a0a0d" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
        <circle cx={cx} cy={cy} r="1.5" fill="rgba(255,255,255,0.6)" />
      </g>
    ))}
  </svg>
);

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
        'radial-gradient(42rem 30rem at 18% -8%, rgba(255,255,255,0.10), transparent 62%), radial-gradient(34rem 24rem at 95% 108%, rgba(255,255,255,0.06), transparent 60%), linear-gradient(168deg, #141419 0%, #070709 70%)',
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
          'linear-gradient(rgba(255,255,255,0.032) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.032) 1px, transparent 1px)',
        backgroundSize: '44px 44px',
        maskImage: 'radial-gradient(ellipse 95% 75% at 30% 18%, black 18%, transparent 75%)',
        WebkitMaskImage: 'radial-gradient(ellipse 95% 75% at 30% 18%, black 18%, transparent 75%)',
      }}
    />
    <RouteDecoration />

    <Group gap="sm" style={{ position: 'relative' }}>
      <ThemeIcon variant="light" radius="md" size="lg">
        <Route size={18} />
      </ThemeIcon>
      <Text fw={800} size="lg" ff="Space Grotesk, Inter, sans-serif" c="white">
        TransMind DSS
      </Text>
    </Group>

    <Stack gap="xl" maw={480} style={{ position: 'relative' }}>
      <Stack gap="md">
        <Text
          size="xs"
          c="dimmed"
          fw={700}
          tt="uppercase"
          style={{ letterSpacing: '0.16em' }}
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
        <Text c="dimmed" size="lg" lh={1.65}>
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
              background: 'rgba(255,255,255,0.028)',
              transition: 'border-color 150ms ease, background 150ms ease',
            }}
            className="auth-feature-tile"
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
          w={440}
          maw="100%"
          shadow="xl"
          padding="xl"
          radius="xl"
          withBorder
          style={{ position: 'relative' }}
        >
          <Stack gap="lg">
            <Stack gap={6} ta="center">
              <Title
                order={2}
                ff="Space Grotesk, Inter, sans-serif"
                style={{ letterSpacing: '-0.02em' }}
              >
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
