'use client';

import Link from 'next/link';
import { useState } from 'react';
import useSWR from 'swr';
import { ServerMetrics } from '@/components/server-metrics';
import { Badge } from '@/components/ui/badge';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Select } from '@/components/ui/form';
import { PageHeader, Section } from '@/components/ui/page';
import { fetcher, withQuery } from '@/lib/api';
import { percent, timeAgo } from '@/lib/format';
import type { OverviewEntry, Page, Project } from '@/lib/types';

const Bar = ({ value }: { value: number }) => (
  <div className="flex items-center gap-2">
    <div className="h-1.5 w-16 overflow-hidden rounded bg-raised" aria-hidden>
      <div className="h-full rounded" style={{ width: `${value}%`, background: value >= 90 ? 'var(--crit)' : value >= 80 ? 'var(--warn)' : 'var(--accent)' }} />
    </div>
    <span>{percent(value, 0)}</span>
  </div>
);

export default function MonitoringPage() {
  const [projectId, setProjectId] = useState('');
  const [picked, setPicked] = useState('');
  const overview = useSWR<OverviewEntry[]>(withQuery('/monitoring/overview', { projectId }), fetcher, { refreshInterval: 15_000, keepPreviousData: true });
  const projects = useSWR<Page<Project>>('/projects?limit=100&sortBy=name&order=asc', fetcher);
  const selected = picked && overview.data?.some((s) => s.serverId === picked) ? picked : overview.data?.[0]?.serverId;

  return (
    <>
      <PageHeader
        title="Monitoring"
        description="Latest simulated readings of every server, refreshed every 15 seconds, with the history of the one you pick."
        actions={
          <>
            <label className="sr-only" htmlFor="mon-project">
              Project
            </label>
            <Select id="mon-project" value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-52">
              <option value="">All projects</option>
              {projects.data?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </>
        }
      />

      <Section className="mb-8">
        {overview.error ? (
          <ErrorState error={overview.error} retry={() => overview.mutate()} />
        ) : !overview.data ? (
          <Skeleton className="m-4 h-40" />
        ) : overview.data.length === 0 ? (
          <EmptyState title="No servers to monitor" hint="Servers you can access appear here once they are registered." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b border-line text-[12px] text-muted">
                  {['Server', 'Status', 'CPU', 'Memory', 'Storage', 'Response', 'Availability (24 h)', 'Last sample'].map((h) => (
                    <th key={h} scope="col" className="px-4 py-2.5 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {overview.data.map((s) => (
                  <tr key={s.serverId} className={`border-b border-line/60 last:border-0 ${s.serverId === selected ? 'bg-accent/8' : 'hover:bg-raised/60'}`}>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setPicked(s.serverId)} aria-pressed={s.serverId === selected} className="text-left font-medium hover:text-accent hover:underline">
                        {s.name}
                      </button>
                      <p className="text-[12px] text-muted">
                        {s.project} / {s.environment}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge value={s.status} />
                    </td>
                    {s.latest?.isAvailable ? (
                      <>
                        <td className="px-4 py-3"><Bar value={s.latest.cpuUsage} /></td>
                        <td className="px-4 py-3"><Bar value={s.latest.memoryUsage} /></td>
                        <td className="px-4 py-3"><Bar value={s.latest.storageUsage} /></td>
                        <td className="px-4 py-3">{s.latest.responseTimeMs} ms</td>
                      </>
                    ) : (
                      <td colSpan={4} className="px-4 py-3 text-muted">
                        {s.latest ? 'Unreachable at the last sample' : s.status === 'MAINTENANCE' ? 'In maintenance, sampling paused' : 'No data yet'}
                      </td>
                    )}
                    <td className="px-4 py-3">{percent(s.availability24h)}</td>
                    <td className="px-4 py-3 text-muted">{s.latest ? timeAgo(s.latest.recordedAt) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      {selected && overview.data && (
        <>
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="text-[17px] font-semibold">{overview.data.find((s) => s.serverId === selected)?.name}</h2>
            <Link href={`/servers/${selected}`} className="text-[13px] text-accent hover:underline">
              Open server page
            </Link>
          </div>
          <ServerMetrics serverId={selected} />
        </>
      )}
    </>
  );
}
