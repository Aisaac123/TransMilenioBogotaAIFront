import type { ReactNode } from 'react';
import { Anchor, Box, Card, Center, Group, SimpleGrid, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { Link } from 'react-router-dom';
import { BarChart3, Database, Route, TrendingUp } from 'lucide-react';
import ThemeToggle from '../../components/ui/ThemeToggle';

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

const stats = [
  { value: '14', label: 'criterios de fitness' },
  { value: 'GTFS', label: 'datos reales Bogotá' },
  { value: 'GA', label: 'algoritmo genético' },
];

/** Decoración: trazado de ruta estilo mapa, puramente estética */
const RouteDecoration = () => (
  <svg
    aria-hidden
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.55 }}
    viewBox="0 0 600 800"
    preserveAspectRatio="xMidYMid slice"
    fill="none"
  >
    <path
      d="M-40 620 C 120 560, 180 700, 320 640 S 520 480, 660 420"
      stroke="rgba(255,255,255,0.09)"
      strokeWidth="1.5"
      strokeDasharray="4 6"
    />
    <path
      d="M-40 180 C 140 240, 260 120, 420 190 S 580 320, 660 280"
      stroke="rgba(255,255,255,0.06)"
      strokeWidth="1.5"
      strokeDasharray="4 6"
    />
    {[
      [120, 620], [320, 640], [520, 480],
      [140, 240], [420, 190], [580, 320],
    ].map(([cx, cy], i) => (
      <g key={i}>
        <circle cx={cx} cy={cy} r="5" fill="#0c0b09" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
        <circle cx={cx} cy={cy} r="1.5" fill="rgba(255,255,255,0.6)" />
      </g>
    ))}
  </svg>
);

/** Watermark tipográfico gigante, estilo editorial */
const Watermark = () => (
  <div
    aria-hidden
    style={{
      position: 'absolute',
      right: -30,
      bottom: -60,
      fontFamily: "'Space Grotesk', sans-serif",
      fontWeight: 700,
      fontSize: 'clamp(6rem, 14vw, 11rem)',
      letterSpacing: '-0.04em',
      lineHeight: 1,
      color: 'rgba(255,255,255,0.035)',
      userSelect: 'none',
      pointerEvents: 'none',
      whiteSpace: 'nowrap',
    }}
  >
    DSS
  </div>
);

const BrandPanel = () => (
  <Box
    visibleFrom="md"
    w="48%"
    mih="100vh"
    p="2.5rem"
    style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      position: 'relative',
      overflow: 'hidden',
      background:
        'radial-gradient(46rem 32rem at 16% -10%, rgba(52,211,153,0.13), transparent 62%), radial-gradient(36rem 26rem at 96% 108%, rgba(110,231,183,0.07), transparent 60%), linear-gradient(168deg, #101d18 0%, #0a120f 72%)',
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
          'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
        backgroundSize: '44px 44px',
        maskImage: 'radial-gradient(ellipse 95% 75% at 30% 18%, black 18%, transparent 75%)',
        WebkitMaskImage: 'radial-gradient(ellipse 95% 75% at 30% 18%, black 18%, transparent 75%)',
      }}
    />
    <RouteDecoration />
    <Watermark />

    <Group gap="sm" style={{ position: 'relative' }}>
      <ThemeIcon
        variant="light"
        radius="md"
        size="lg"
        style={{ backgroundColor: 'rgba(52,211,153,0.15)', color: '#6ee7b7' }}
      >
        <Route size={18} />
      </ThemeIcon>
      <Text fw={800} size="lg" ff="Space Grotesk, Inter, sans-serif" c="white">
        TransMind DSS
      </Text>
    </Group>

    <Stack gap="2.5rem" maw={500} style={{ position: 'relative' }}>
      <Stack gap="md">
        <Text
          size="xs"
          c="dimmed"
          fw={700}
          tt="uppercase"
          style={{ letterSpacing: '0.18em' }}
        >
          Sistema de Soporte a Decisiones
        </Text>
        <Title
          order={1}
          c="white"
          ff="Space Grotesk, Inter, sans-serif"
          style={{ letterSpacing: '-0.035em', lineHeight: 1.06, fontSize: 'clamp(2.2rem, 4vw, 3.4rem)' }}
        >
          Ingeniería de rutas para el transporte público de Bogotá
        </Title>
        <Text c="dimmed" size="lg" lh={1.7}>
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
              <ThemeIcon variant="default" radius="sm" size="sm" c="#6ee7b7" style={{ backgroundColor: 'rgba(52,211,153,0.1)' }}>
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

      <Group gap="xl" wrap="wrap">
        {stats.map((s) => (
          <Stack key={s.label} gap={0}>
            <Text
              fw={700}
              ff="Space Grotesk, Inter, sans-serif"
              c="white"
              style={{ fontSize: '1.4rem', letterSpacing: '-0.02em', lineHeight: 1 }}
            >
              {s.value}
            </Text>
            <Text size="xs" c="dimmed">
              {s.label}
            </Text>
          </Stack>
        ))}
      </Group>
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
      {/* Toggle de tema accesible desde el inicio de sesión */}
      <Box style={{ position: 'fixed', top: 16, right: 16, zIndex: 10 }}>
        <ThemeToggle />
      </Box>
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
          w={450}
          maw="100%"
          shadow="xl"
          padding="2rem"
          radius="xl"
          withBorder
          style={{ position: 'relative' }}
        >
          <Stack gap="lg">
            <Stack gap={6} ta="center">
              <ThemeIcon
                size={44}
                radius="xl"
                variant="light"
                mb={4}
                style={{ backgroundColor: 'var(--brand-soft)', color: 'var(--brand)' }}
              >
                <Route size={20} />
              </ThemeIcon>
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
