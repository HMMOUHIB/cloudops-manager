'use client';

import Link from 'next/link';
import { useState } from 'react';
import useSWR from 'swr';
import { ChartLegend, MetricChart, RangeSelect, type Series } from '@/components/charts';
import { FleetStrip } from '@/components/fleet-strip';
import { Badge } from '@/components/ui/badge';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Select } from '@/components/ui/form';
import { PageHeader, Section } from '@/components/ui/page';
import { fetcher, withQuery } from '@/lib/api';
import { formatDateTime, percent, timeAgo } from '@/lib/format';
import type { Activity, DashboardSummary, Fleet, Incident, Page, Project, RangeKey, Trends } from '@/lib/types';

const REFRESH_MS = 15_000;
const TREND_SERIES: Series[] = [
  { key: 'cpu', label: 'CPU', color: 'var(--accent)' },
  { key: 'memory', label: 'Memory', color: 'var(--warn)' },
];

function Figure({ label, value, detail, href }: { label: string; value: string; detail?: React.ReactNode; href?: string }) {
  const body = (
    <>
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-1 text-[28px] leading-none font-semibold">{value}</p>
      {detail && <div className="mt-2 text-[13px] text-muted">{detail}</div>}
    </>
  );
  const cls = 'block px-5 py-4 hover:bg-raised/50';
  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export default function DashboardPage() {
  const [range, setRange] = useState<RangeKey>('24h');
  const [projectId, setProjectId] = useState('');
  const q = { range, projectId };
  const opts = { refreshInterval: REFRESH_MS, keepPreviousData: true };

  const summary = useSWR<DashboardSummary>(withQuery('/dashboard/summary', q), fetcher, opts);
  const fleet = useSWR<Fleet>(withQuery('/dashboard/fleet', q), fetcher, opts);
  const trends = useSWR<Trends>(withQuery('/dashboard/trends', q), fetcher, opts);
  const incidents = useSWR<Page<Incident>>(withQuery('/incidents', { limit: 5, sortBy: 'startedAt', order: 'desc', projectId }), fetcher, opts);
  const activity = useSWR<Activity[]>(withQuery('/dashboard/activity', { limit: 8 }), fetcher, opts);
  const projects = useSWR<Page<Project>>('/projects?limit=100&sortBy=name&order=asc', fetcher);

  const s = summary.data;
  const sv = s?.servers;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Health of your fleet right now, and how it behaved over the selected period."
        actions={
          <>
            <label className="sr-only" htmlFor="project-filter">
              Project
            </label>
            <Select id="project-filter" value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-52">
              <option value="">All projects</option>
              {projects.data?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <RangeSelect value={range} onChange={setRange} />
          </>
        }
      />

      <Section className="mb-6">
        {summary.error ? (
          <ErrorState error={summary.error} retry={() => summary.mutate()} />
        ) : !s ? (
          <div className="grid grid-cols-2 gap-px lg:grid-cols-5" role="status" aria-label="Loading figures">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="px-5 py-4">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="mt-3 h-7 w-16" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 divide-line max-lg:[&>*:nth-child(odd)]:border-r max-lg:[&>*]:border-b lg:grid-cols-5 lg:divide-x [&>*]:border-line">
            <Figure
              label="Servers"
              value={String(sv!.total)}
              href="/servers"
              detail={
                <span className="flex flex-wrap gap-x-3">
                  <span className="text-ok">{sv!.healthy} healthy</span>
                  <span className={sv!.warning ? 'text-warn' : ''}>{sv!.warning} warning</span>
                  <span className={sv!.critical ? 'text-crit' : ''}>{sv!.critical} critical</span>
                  <span className={sv!.offline ? 'text-crit' : ''}>{sv!.offline} offline</span>
                </span>
              }
            />
            <Figure label={`Availability (${range})`} value={percent(s.availability)} detail={s.avgCpu !== null ? `CPU ${percent(s.avgCpu, 0)} · memory ${percent(s.avgMemory, 0)} on average` : 'No samples yet'} />
            <Figure
              label="Active alerts"
              value={String(s.alerts.active)}
              href="/alerts?status=OPEN"
              detail={`${s.alerts.bySeverity.CRITICAL} critical, ${s.alerts.bySeverity.WARNING} warning on ${s.alerts.affectedServers} server${s.alerts.affectedServers === 1 ? '' : 's'}`}
            />
            <Figure label="Open incidents" value={String(s.incidents.open)} href="/incidents" detail="Open or being investigated" />
            <Figure
              label="Applications"
              value={`${s.applications.running}/${s.applications.total}`}
              href="/applications"
              detail={`${s.applications.failed} failed, ${s.applications.deploying} deploying · ${s.projects.active}/${s.projects.total} projects active`}
            />
          </div>
        )}
      </Section>

      <Section title="Fleet availability" className="mb-6" actions={<span className="text-[13px] text-muted">Each segment is {fleet.data ? `${Math.round(fleet.data.bucketSeconds / 60)} min` : 'a time slice'}, oldest on the left</span>}>
        {fleet.error ? (
          <ErrorState error={fleet.error} retry={() => fleet.mutate()} />
        ) : !fleet.data ? (
          <div className="space-y-3 p-4" role="status" aria-label="Loading fleet">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-6" />
            ))}
          </div>
        ) : fleet.data.servers.length === 0 ? (
          <EmptyState title="No servers to show" hint="Servers you can access appear here with their availability history." />
        ) : (
          <ul className="divide-y divide-line/60">
            {fleet.data.servers.map((srv) => (
              <li key={srv.serverId} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[14rem_7rem_1fr_4rem]">
                <div className="min-w-0">
                  <Link href={`/servers/${srv.serverId}`} className="block truncate font-medium hover:text-accent hover:underline">
                    {srv.name}
                  </Link>
                  <p className="truncate text-[12px] text-muted">
                    {srv.project.name} / {srv.environment}
                  </p>
                </div>
                <div className="justify-self-end md:justify-self-start">
                  <Badge value={srv.status} />
                </div>
                <div className="col-span-2 md:col-span-1">
                  <FleetStrip cells={srv.strip} name={srv.name} />
                </div>
                <p className="hidden text-right md:block">{percent(srv.availability, 1)}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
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
          <Section title="Recent incidents" actions={<Link href="/incidents" className="text-[13px] text-accent hover:underline">All incidents</Link>}>
            {incidents.error ? (
              <ErrorState error={incidents.error} retry={() => incidents.mutate()} />
            ) : !incidents.data ? (
              <Skeleton className="m-4 h-20" />
            ) : incidents.data.items.length === 0 ? (
              <EmptyState title="No incidents" hint="Nothing has gone wrong in the projects you can see." />
            ) : (
              <ul className="divide-y divide-line/60">
                {incidents.data.items.map((i) => (
                  <li key={i.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <Link href={`/incidents/${i.id}`} className="truncate font-medium hover:text-accent hover:underline">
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
                  <li key={a.id} className="px-4 py-2.5">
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
    </>
  );
}
