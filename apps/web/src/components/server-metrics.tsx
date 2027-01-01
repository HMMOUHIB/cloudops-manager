'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { fetcher, withQuery } from '@/lib/api';
import { formatDateTime, percent } from '@/lib/format';
import type { MetricHistory, RangeKey } from '@/lib/types';
import { ChartLegend, MetricChart, RangeSelect, type Series } from './charts';
import { Badge } from './ui/badge';
import { EmptyState, ErrorState, Skeleton } from './ui/feedback';
import { Section } from './ui/page';

interface Latest {
  server: { id: string; name: string; status: string };
  latest: { cpuUsage: number; memoryUsage: number; storageUsage: number; isAvailable: boolean; responseTimeMs: number | null; recordedAt: string; source: string } | null;
  availability24h: number | null;
}

const CPU_MEM: Series[] = [
  { key: 'cpu', label: 'CPU', color: 'var(--brand)' },
  { key: 'memory', label: 'Memory', color: 'var(--moon)' },
];
const STORAGE: Series[] = [{ key: 'storage', label: 'Storage', color: 'var(--ok)' }];
const AVAILABILITY: Series[] = [{ key: 'availability', label: 'Availability', color: 'var(--ok)' }];
const RESPONSE: Series[] = [{ key: 'responseTimeMs', label: 'Response time', color: 'var(--brand)' }];

function Reading({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-4 py-3">
      <p className="text-[12px] text-muted">{label}</p>
      <p className="mt-0.5 font-display text-[30px] leading-none font-extrabold italic">{value}</p>
    </div>
  );
}

/** Current readings plus history charts of one server (used by the server page and the monitoring page). */
export function ServerMetrics({ serverId }: { serverId: string }) {
  const [range, setRange] = useState<RangeKey>('6h');
  const opts = { refreshInterval: 15_000, keepPreviousData: true };
  const latest = useSWR<Latest>(`/monitoring/servers/${serverId}/latest`, fetcher, opts);
  const history = useSWR<MetricHistory>(withQuery(`/monitoring/servers/${serverId}/metrics`, { range, points: 60 }), fetcher, opts);
  const l = latest.data?.latest;

  return (
    <div className="flex flex-col gap-6">
      <Section title="Current readings" actions={<span className="text-[13px] text-muted">{l ? `Sampled ${formatDateTime(l.recordedAt)} · ${l.source.toLowerCase()}` : ''}</span>}>
        {latest.error ? (
          <ErrorState error={latest.error} retry={() => latest.mutate()} />
        ) : !latest.data ? (
          <Skeleton className="m-4 h-14" />
        ) : !l ? (
          <EmptyState title="No sample yet" hint="The first sample arrives within the next monitoring cycle, or take one manually." />
        ) : (
          <div className="grid grid-cols-2 divide-line sm:grid-cols-3 lg:grid-cols-6 lg:divide-x">
            <Reading label="Reachability" value={l.isAvailable ? 'Reachable' : 'Unreachable'} />
            <Reading label="CPU" value={l.isAvailable ? percent(l.cpuUsage) : '-'} />
            <Reading label="Memory" value={l.isAvailable ? percent(l.memoryUsage) : '-'} />
            <Reading label="Storage" value={percent(l.storageUsage)} />
            <Reading label="Response time" value={l.responseTimeMs === null ? '-' : `${l.responseTimeMs} ms`} />
            <Reading label="Availability (24 h)" value={percent(latest.data.availability24h)} />
          </div>
        )}
      </Section>

      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[34px] leading-none font-extrabold uppercase italic">History</h2>
        <RangeSelect value={range} onChange={setRange} />
      </div>

      {history.error ? (
        <Section>
          <ErrorState error={history.error} retry={() => history.mutate()} />
        </Section>
      ) : !history.data ? (
        <Section>
          <Skeleton className="m-4 h-60" />
        </Section>
      ) : history.data.points.length === 0 ? (
        <Section>
          <EmptyState title="No data in this range" hint="Pick a longer range, or wait for the next sample." />
        </Section>
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          <Section title="CPU and memory" actions={<ChartLegend series={CPU_MEM} />}>
            <div className="p-4">
              <MetricChart points={history.data.points} series={CPU_MEM} range={range} />
            </div>
          </Section>
          <Section title="Storage used" actions={<ChartLegend series={STORAGE} />}>
            <div className="p-4">
              <MetricChart points={history.data.points} series={STORAGE} range={range} />
            </div>
          </Section>
          <Section title="Availability" actions={<Badge value="INFO" label="100% = every sample reachable" />}>
            <div className="p-4">
              <MetricChart points={history.data.points} series={AVAILABILITY} range={range} />
            </div>
          </Section>
          <Section title="Response time">
            <div className="p-4">
              <MetricChart points={history.data.points} series={RESPONSE} range={range} unit=" ms" domain={[0, 'auto']} />
            </div>
          </Section>
        </div>
      )}
      <p className="text-[12px] text-muted">All values are simulated: they come from a deterministic generator, not from a real machine.</p>
    </div>
  );
}
