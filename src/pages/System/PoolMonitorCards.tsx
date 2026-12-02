import { Badge, Box, Card, Divider, Group, SimpleGrid, Text } from '@mantine/core';
import { Gauge, Zap } from 'lucide-react';
import SectionHeader from '../../components/ui/SectionHeader';
import { WorkerPoolGrid } from './WorkerPoolGrid';
import { LiveDot, Stat } from './statusShared';
import type { SystemMonitor, SystemPool } from '../../services/types/system.types';

/** Pool de workers + estado del monitor de recursos. */
const PoolMonitorCards = ({
  pool,
  monitor,
  dynamicWorkers,
}: {
  pool: SystemPool | undefined;
  monitor: SystemMonitor | undefined;
  dynamicWorkers: boolean;
}) => (
  <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
    <Card withBorder padding="xl" radius="lg">
      <SectionHeader
        title="Pool de Workers"
        description="Leases de paralelismo compartidos entre ejecuciones"
        icon={<Zap size={18} />}
      />
      <Divider my="md" />
      {pool && <WorkerPoolGrid pool={pool} />}
      <SimpleGrid cols={3} mt="lg">
        <Stat label="Total" value={pool?.total ?? '—'} />
        {/* key por valor: al cambiar el lease el span re-monta y el pop
            de CSS se re-dispara — el contador "rebota" al moverse. */}
        <Stat
          label="Ocupados"
          accent="var(--brand)"
          value={
            <Box
              component="span"
              key={pool?.held ?? 'none'}
              style={{ display: 'inline-block', animation: 'stat-pop 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }}
            >
              {pool?.held ?? '—'}
            </Box>
          }
        />
        <Stat
          label="Libres"
          accent="var(--mantine-color-dimmed)"
          value={
            <Box
              component="span"
              key={pool?.free ?? 'none'}
              style={{ display: 'inline-block', animation: 'stat-pop 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }}
            >
              {pool?.free ?? '—'}
            </Box>
          }
        />
      </SimpleGrid>
    </Card>

    <Card withBorder padding="xl" radius="lg">
      <SectionHeader
        title="Monitor de Recursos"
        description="Ajuste dinámico de workers según CPU/RAM"
        icon={<Gauge size={18} />}
      />
      <Divider my="md" />
      <Group gap="xl" mb="md">
        <div>
          <Text size="xs" c="dimmed" tt="uppercase" lts={0.8}>Estado</Text>
          <Group gap={8} mt={4}>
            <LiveDot on={monitor?.running ?? false} />
            <Text size="sm" fw={700}>{monitor?.running ? 'Activo' : 'Detenido'}</Text>
          </Group>
        </div>
        <div>
          <Text size="xs" c="dimmed" tt="uppercase" lts={0.8}>Workers ajustados</Text>
          <Text
            size="xl"
            fw={800}
            ff="monospace"
            mt={4}
            style={{
              fontVariantNumeric: 'tabular-nums',
              color: monitor?.adjusted_workers != null ? 'var(--brand)' : undefined,
            }}
          >
            {monitor?.adjusted_workers ?? '—'}
          </Text>
        </div>
        <div>
          <Text size="xs" c="dimmed" tt="uppercase" lts={0.8}>Dinámico</Text>
          <Badge
            mt={6}
            color={dynamicWorkers ? 'brand' : 'gray'}
            variant="light"
          >
            {dynamicWorkers ? 'Activo' : 'Inactivo'}
          </Badge>
        </div>
      </Group>
      <Text size="xs" c="dimmed" lh={1.6}>
        Reduce workers si CPU/RAM superan los umbrales y los aumenta cuando
        el uso baja. El ajuste se publica a las ejecuciones en curso cada ciclo.
      </Text>
    </Card>
  </SimpleGrid>
);

export default PoolMonitorCards;
