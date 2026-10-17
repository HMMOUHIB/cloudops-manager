'use client';

import { AppWindow, BellRing, Siren, Server } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import useSWR from 'swr';
import { ChartLegend, MetricChart, RangeSelect, type Series } from '@/components/charts';
import { AttentionItem, ServerPanel, ServerPoster, Tile } from '@/components/dashboard-parts';
import { Badge } from '@/components/ui/badge';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Select } from '@/components/ui/form';
import { Section } from '@/components/ui/page';
import { fetcher, withQuery } from '@/lib/api';
import { useMe } from '@/lib/auth';
import { formatDateTime, percent, timeAgo } from '@/lib/format';
import type { Activity, DashboardSummary, Fleet, Incident, Page, Project, RangeKey, Trends } from '@/lib/types';

const REFRESH_MS = 15_000;
const TREND_SERIES: Series[] = [
  { key: 'cpu', label: 'CPU', color: 'var(--accent)' },
  { key: 'memory', label: 'Memory', color: 'var(--warn)' },
];
const SEVERITY_RANK: Record<string, number> = { OFFLINE: 0, CRITICAL: 1, WARNING: 2, MAINTENANCE: 3, HEALTHY: 4 };

const Heading = ({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) => (
  <div className="mb-3 flex items-center justify-between gap-3">
    <h2 className="text-[16px] font-extrabold">{children}</h2>
    {right}
  </div>
);

export default function DashboardPage() {
  const { user } = useMe();
  const [range, setRange] = useState<RangeKey>('24h');
  const [projectId, setProjectId] = useState('');
  const [picked, setPicked] = useState<string>();
  const q = { range, projectId };
  const opts = { refreshInterval: REFRESH_MS, keepPreviousData: true };

  const summary = useSWR<DashboardSummary>(withQuery('/dashboard/summary', q), fetcher, opts);
  const fleet = useSWR<Fleet>(withQuery('/dashboard/fleet', q), fetcher, opts);
  const trends = useSWR<Trends>(withQuery('/dashboard/trends', q), fetcher, opts);
  const incidents = useSWR<Page<Incident>>(withQuery('/incidents', { limit: 5, sortBy: 'startedAt', order: 'desc', projectId }), fetcher, opts);
  const activity = useSWR<Activity[]>(withQuery('/dashboard/activity', { limit: 6 }), fetcher, opts);
  const projects = useSWR<Page<Project>>('/projects?limit=100&sortBy=name&order=asc', fetcher);

  const s = summary.data;
  const servers = fleet.data?.servers ?? [];
  const needAttention = servers.filter((x) => x.status !== 'HEALTHY').sort((a, b) => SEVERITY_RANK[a.status] - SEVERITY_RANK[b.status]);
  const sorted = [...servers].sort((a, b) => SEVERITY_RANK[a.status] - SEVERITY_RANK[b.status] || a.name.localeCompare(b.name));
  const selectedId = picked && servers.some((x) => x.serverId === picked) ? picked : sorted[0]?.serverId;
  const firstName = user?.name.split(' ')[0];

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[30px] leading-tight font-extrabold tracking-tight">{firstName ? `Hi ${firstName}` : 'Dashboard'}</h1>
            <p className="mt-1 text-muted">Here is how your fleet is doing right now.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="project-filter">
              Project
            </label>
            <Select id="project-filter" value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-48 rounded-full">
              <option value="">All projects</option>
              {projects.data?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <RangeSelect value={range} onChange={setRange} />
          </div>
        </header>

        <section aria-label="Overview">
          <Heading>Overview</Heading>
          {summary.error ? (
            <Section>
              <ErrorState error={summary.error} retry={() => summary.mutate()} />
            </Section>
          ) : !s ? (
            <div className="flex gap-4 overflow-hidden" role="status" aria-label="Loading figures">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-[150px] min-w-[210px] flex-1 rounded-3xl" />
              ))}
            </div>
          ) : (
            <>
              <div className="no-scrollbar -mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-1 [&>*]:flex-1 [&>*]:snap-start">
                <Tile
                  href="/servers"
                  title="Servers"
                  icon={Server}
                  gradient="var(--tile-orange)"
                  detail={`${s.servers.total} total · ${s.servers.healthy} healthy`}
                />
                <Tile
                  href="/alerts?status=OPEN"
                  title="Active alerts"
                  icon={BellRing}
                  gradient="var(--tile-violet)"
                  detail={`${s.alerts.bySeverity.CRITICAL} critical · ${s.alerts.bySeverity.WARNING} warning`}
                />
                <Tile href="/incidents" title="Incidents" icon={Siren} gradient="var(--tile-blue)" detail={`${s.incidents.open} open or investigating`} />
                <Tile
                  href="/applications"
                  title="Applications"
                  icon={AppWindow}
                  gradient="var(--tile-amber)"
                  dark
                  detail={`${s.applications.running}/${s.applications.total} running`}
                />
              </div>
              <p className="mt-3 text-[13px] text-muted">
                Availability {percent(s.availability)} over {range}
                {s.avgCpu !== null ? ` · average CPU ${percent(s.avgCpu, 0)}, memory ${percent(s.avgMemory, 0)}` : ' · no samples yet'}
                {` · ${s.servers.warning} warning, ${s.servers.critical} critical, ${s.servers.offline} offline, ${s.servers.maintenance} in maintenance`}
              </p>
            </>
          )}
        </section>

        <section className="mt-8" aria-label="Needs attention">
          <Heading>Needs attention</Heading>
          {fleet.error ? null : !fleet.data ? (
            <Skeleton className="h-16 rounded-2xl" />
          ) : needAttention.length === 0 ? (
            <p className="rounded-2xl bg-ok/10 px-4 py-3 font-semibold text-ok">Every server is healthy.</p>
          ) : (
            <div className="grid gap-1 sm:grid-cols-2 2xl:grid-cols-3">
              {needAttention.slice(0, 6).map((x) => (
                <AttentionItem key={x.serverId} server={x} />
              ))}
            </div>
          )}
        </section>

        <section className="mt-8" aria-label="Servers">
          <Heading right={<span className="text-[12px] text-muted">Strip = availability, oldest on the left{fleet.data ? `, ${Math.round(fleet.data.bucketSeconds / 60)} min per segment` : ''}</span>}>
            Servers
          </Heading>
          {fleet.error ? (
            <Section>
              <ErrorState error={fleet.error} retry={() => fleet.mutate()} />
            </Section>
          ) : !fleet.data ? (
            <div className="flex gap-3 overflow-hidden" role="status" aria-label="Loading servers">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-[180px] w-[190px] shrink-0 rounded-3xl" />
              ))}
            </div>
          ) : servers.length === 0 ? (
            <Section>
              <EmptyState title="No servers to show" hint="Servers you can access appear here with their availability history." />
            </Section>
          ) : (
            <div className="no-scrollbar -mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2">
              {sorted.map((x) => (
                <ServerPoster key={x.serverId} server={x} selected={x.serverId === selectedId} onSelect={() => setPicked(x.serverId)} />
              ))}
            </div>
          )}
        </section>

        <div className="mt-8 grid gap-6 2xl:grid-cols-[1.4fr_1fr]">
          <Section title="CPU and memory" actions={<ChartLegend series={TREND_SERIES} />}>
            <div className="p-4">
              {trends.error ? (
                <ErrorState error={trends.error} retry={() => trends.mutate()} />
              ) : !trends.data ? (
                <Skeleton className="h-60" />
              ) : trends.data.points.length === 0 ? (
                <EmptyState title="No metrics in this range" hint="Samples appear once the monitoring engine has run for a few minutes." />
              ) : (
                <>
                  <MetricChart points={trends.data.points} series={TREND_SERIES} range={range} />
                  <p className="mt-2 text-[12px] text-muted">
                    Average across {trends.data.serverCount} server{trends.data.serverCount === 1 ? '' : 's'}. Simulated values.
                  </p>
                </>
              )}
            </div>
          </Section>

          <div className="flex flex-col gap-6">
            <Section title="Recent incidents" actions={<Link href="/incidents" className="text-[13px] font-semibold text-accent hover:underline">All incidents</Link>}>
              {incidents.error ? (
                <ErrorState error={incidents.error} retry={() => incidents.mutate()} />
              ) : !incidents.data ? (
                <Skeleton className="m-4 h-20" />
              ) : incidents.data.items.length === 0 ? (
                <EmptyState title="No incidents" hint="Nothing has gone wrong in the projects you can see." />
              ) : (
                <ul className="divide-y divide-line/60">
                  {incidents.data.items.map((i) => (
                    <li key={i.id} className="px-5 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <Link href={`/incidents/${i.id}`} className="truncate font-bold hover:text-accent hover:underline">
                          {i.title}
                        </Link>
                        <Badge value={i.status} />
                      </div>
                      <p className="mt-0.5 text-[12px] text-muted">
                        {i.severity.toLowerCase()} · {i.project.name} · {formatDateTime(i.startedAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Recent activity">
              {activity.error ? (
                <ErrorState error={activity.error} retry={() => activity.mutate()} />
              ) : !activity.data ? (
                <Skeleton className="m-4 h-24" />
              ) : activity.data.length === 0 ? (
                <EmptyState title="No activity yet" />
              ) : (
                <ul className="divide-y divide-line/60">
                  {activity.data.map((a) => (
                    <li key={a.id} className="px-5 py-2.5">
                      <p>{a.summary}</p>
                      <p className="text-[12px] text-muted">
                        {a.actor?.name ?? 'System'} · {timeAgo(a.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </div>
      </div>

      <ServerPanel serverId={selectedId} />
    </div>
  );
}
