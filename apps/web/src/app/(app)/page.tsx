'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import {
  ChartLegend,
  MetricChart,
  RangeSelect,
  type Series,
} from '@/components/charts';
import { Art, type ArtName } from '@/components/art';
import {
  AttentionRow,
  fleetHeadline,
  FleetRow,
  ServerPanel,
} from '@/components/dashboard-parts';
import { FleetRack } from '@/components/fleet-rack';
import { Badge } from '@/components/ui/badge';
import {
  EmptyState,
  ErrorState,
  Skeleton,
  TableSkeleton,
} from '@/components/ui/feedback';
import { Select } from '@/components/ui/form';
import { Section } from '@/components/ui/page';
import { fetcher, withQuery } from '@/lib/api';
import { formatDateTime, humanize, percent, timeAgo } from '@/lib/format';
import type {
  Activity,
  DashboardSummary,
  Fleet,
  Incident,
  Page,
  Project,
  RangeKey,
  Trends,
} from '@/lib/types';

const REFRESH_MS = 15_000;
const TREND_SERIES: Series[] = [
  { key: 'cpu', label: 'CPU', color: 'var(--brand)' },
  { key: 'memory', label: 'Memory', color: 'var(--moon)' },
];
const SEVERITY_RANK: Record<string, number> = {
  OFFLINE: 0,
  CRITICAL: 1,
  WARNING: 2,
  MAINTENANCE: 3,
  HEALTHY: 4,
};

/** Figure card under the rack; the whole card links to the page that explains the number. */
function Figure({
  href,
  art,
  label,
  value,
  detail,
  alarm,
}: {
  href: string;
  art: ArtName;
  label: string;
  value: string | number;
  detail: string;
  alarm?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`cut group relative flex min-h-[116px] items-center gap-2 border p-3 transition-colors ${alarm ? 'border-[#ff4a72]/50 bg-gradient-to-br from-[#d00034] to-[#5d041c] text-white' : 'glass border-line hover:border-muted'}`}
    >
      <Art
        name={art}
        className="size-[84px] transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-6 max-sm:size-14"
      />
      <span className="min-w-0">
        <span
          className={`block text-[13px] leading-tight ${alarm ? 'text-white/90' : 'text-muted'}`}
        >
          {label}
        </span>
        <span className="block font-display text-[42px] leading-[1.05] font-extrabold italic">
          {value}
        </span>
        <span
          className={`block text-[12px] leading-tight ${alarm ? 'text-white/90' : 'text-muted'}`}
        >
          {detail}
        </span>
      </span>
    </Link>
  );
}

/** Says how old the readings on screen are, counting up between two refreshes. */
function LiveClock({ since }: { since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [since]);
  const age = Math.max(0, Math.round((now - since) / 1000));
  return (
    <p className="cut-sm flex h-10 items-center gap-2 border border-line bg-canvas/80 px-3 text-[13px] font-semibold whitespace-nowrap">
      <span
        aria-hidden
        className="size-2 bg-[#ff2a55]"
        style={{ animation: 'pulse-dot 1.4s ease-in-out infinite' }}
      />
      Live, updated {age < 2 ? 'now' : `${age} s ago`}
    </p>
  );
}

export default function DashboardPage() {
  const [range, setRange] = useState<RangeKey>('24h');
  const [projectId, setProjectId] = useState('');
  const [picked, setPicked] = useState<string>();
  const q = { range, projectId };
  const opts = { refreshInterval: REFRESH_MS, keepPreviousData: true };

  const summary = useSWR<DashboardSummary>(
    withQuery('/dashboard/summary', q),
    fetcher,
    opts,
  );
  const fleet = useSWR<Fleet>(withQuery('/dashboard/fleet', q), fetcher, opts);
  const trends = useSWR<Trends>(
    withQuery('/dashboard/trends', q),
    fetcher,
    opts,
  );
  const incidents = useSWR<Page<Incident>>(
    withQuery('/incidents', {
      limit: 5,
      sortBy: 'startedAt',
      order: 'desc',
      projectId,
    }),
    fetcher,
    opts,
  );
  const activity = useSWR<Activity[]>(
    withQuery('/dashboard/activity', { limit: 6 }),
    fetcher,
    opts,
  );
  const projects = useSWR<Page<Project>>(
    '/projects?limit=100&sortBy=name&order=asc',
    fetcher,
  );

  const s = summary.data;
  const servers = fleet.data?.servers ?? [];
  const needAttention = servers
    .filter((x) => x.status !== 'HEALTHY')
    .sort((a, b) => SEVERITY_RANK[a.status] - SEVERITY_RANK[b.status]);
  const sorted = [...servers].sort(
    (a, b) =>
      SEVERITY_RANK[a.status] - SEVERITY_RANK[b.status] ||
      a.name.localeCompare(b.name),
  );
  const selectedId =
    picked && servers.some((x) => x.serverId === picked)
      ? picked
      : sorted[0]?.serverId;

  const headline = fleet.data ? fleetHeadline(servers) : 'Reading the fleet';

  // when the readings on screen last changed; also makes the rack blink
  const [stamp, setStamp] = useState(0);
  useEffect(() => {
    if (fleet.data && !fleet.isValidating) setStamp(Date.now());
  }, [fleet.data, fleet.isValidating]);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_350px]">
      <div className="flex min-w-0 flex-col gap-5">
        <section aria-label="Overview"
          className="cut flare relative isolate h-[660px] sm:h-[600px] overflow-hidden border border-line text-fg "
        >
          {fleet.data && servers.length > 0 && (
            <FleetRack
              servers={sorted}
              selectedId={selectedId}
              onSelect={setPicked}
              stamp={stamp}
            />
          )}
          {fleet.data && servers.length === 0 && <Art name="server" className="absolute top-[46%] left-1/2 size-56 -translate-1/2" />}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-canvas via-canvas/70 to-transparent"
            aria-hidden
          />
          <div className="absolute inset-x-0 top-0 flex flex-wrap items-center gap-2 p-4 sm:p-5">
            <label className="sr-only" htmlFor="project-filter">
              Project
            </label>
            <Select
              id="project-filter"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="!w-44"
            >
              <option value="">All projects</option>
              {projects.data?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <RangeSelect value={range} onChange={setRange} />
            {stamp > 0 && (
              <div className="ml-auto max-sm:ml-1">
                <LiveClock since={stamp} />
              </div>
            )}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 p-5 sm:p-6">
            <div>
              <h1
                className="font-display text-[clamp(50px,5.6vw,92px)] leading-[0.82] font-black uppercase italic"
                aria-live="polite"
              >
                {headline}
              </h1>
              {fleet.data && servers.length > 0 && (
                <p className="mt-3 text-[15px] text-fg/85">
                  {needAttention.length === 0
                    ? `All ${servers.length} servers answer and stay under their alert thresholds.`
                    : `${needAttention.length} of ${servers.length} servers need a look. The rest are healthy.`}
                </p>
              )}
              {fleet.data && servers.length === 0 && (
                <p className="mt-3 text-[15px] text-fg/85">
                  Servers appear here once they are registered in a project you can see.
                </p>
              )}
            </div>
            {s && s.availability !== null && (
              <p className="text-right text-[13px] text-fg/85 max-sm:hidden">
                <span className="block font-display text-[48px] leading-[0.9] font-extrabold text-fg italic">
                  {percent(s.availability)}
                </span>
                available, last {range}
              </p>
            )}
          </div>
        </section>

        <section aria-label="Figures">
          {summary.error ? (
            <Section>
              <ErrorState
                error={summary.error}
                retry={() => summary.mutate()}
              />
            </Section>
          ) : !s ? (
            <div
              className="grid grid-cols-2 gap-3 2xl:grid-cols-4"
              role="status"
              aria-label="Loading figures"
            >
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-[116px]" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 2xl:grid-cols-4">
              <Figure
                href="/alerts?status=OPEN"
                art="bell"
                label="Active alerts"
                value={s.alerts.active}
                alarm={s.alerts.bySeverity.CRITICAL > 0}
                detail={`${s.alerts.bySeverity.CRITICAL} critical, ${s.alerts.bySeverity.WARNING} warning`}
              />
              <Figure
                href="/incidents"
                art="siren"
                label="Open incidents"
                value={s.incidents.open}
                detail="Open or investigating"
              />
              <Figure
                href="/applications"
                art="container"
                label="Apps running"
                value={`${s.applications.running}/${s.applications.total}`}
                detail={
                  s.applications.failed > 0
                    ? `${s.applications.failed} failed`
                    : 'None failed'
                }
              />
              <Figure
                href="/monitoring"
                art="chip"
                label="Average CPU"
                value={percent(s.avgCpu, 0)}
                detail={`Memory ${percent(s.avgMemory, 0)}`}
              />
            </div>
          )}
        </section>

        <Section
          title="Servers"
          actions={
            fleet.data && servers.length > 0 ? (
              <span className="text-right text-[13px] text-muted">
                Availability, oldest on the left. One bar is{' '}
                {Math.round(fleet.data.bucketSeconds / 60)} min.
              </span>
            ) : undefined
          }
        >
          {fleet.error ? (
            <ErrorState error={fleet.error} retry={() => fleet.mutate()} />
          ) : !fleet.data ? (
            <TableSkeleton rows={6} cols={3} />
          ) : servers.length === 0 ? (
            <EmptyState
              art="server"
              title="No servers to show"
              hint="Servers you can access appear here with their availability history."
            />
          ) : (
            <ul className="divide-y divide-line">
              {sorted.map((x) => (
                <FleetRow
                  key={x.serverId}
                  server={x}
                  selected={x.serverId === selectedId}
                  onSelect={() => setPicked(x.serverId)}
                />
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="CPU and memory"
          actions={<ChartLegend series={TREND_SERIES} />}
        >
          <div className="p-4">
            {trends.error ? (
              <ErrorState error={trends.error} retry={() => trends.mutate()} />
            ) : !trends.data ? (
              <Skeleton className="h-60" />
            ) : trends.data.points.length === 0 ? (
              <EmptyState
                title="No metrics in this range"
                hint="Samples appear once the monitoring engine has run for a few minutes."
              />
            ) : (
              <>
                <MetricChart
                  points={trends.data.points}
                  series={TREND_SERIES}
                  range={range}
                />
                <p className="mt-2 text-[12px] text-muted">
                  Average across {trends.data.serverCount} server
                  {trends.data.serverCount === 1 ? '' : 's'}. Simulated values.
                </p>
              </>
            )}
          </div>
        </Section>
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <Section title="Needs attention">
          {!fleet.data ? (
            <Skeleton className="m-4 h-28" />
          ) : needAttention.length === 0 ? (
            <EmptyState
              art="shield"
              title="Nothing needs you"
              hint={servers.length > 0 ? 'Every server is healthy.' : undefined}
            />
          ) : (
            <ul className="divide-y divide-line">
              {needAttention.slice(0, 5).map((x) => (
                <AttentionRow
                  key={x.serverId}
                  server={x}
                  selected={x.serverId === selectedId}
                  onSelect={() => setPicked(x.serverId)}
                />
              ))}
            </ul>
          )}
        </Section>
        <ServerPanel serverId={selectedId} />
        <Section
          title="Recent incidents"
          actions={
            <Link
              href="/incidents"
              className="text-[13px] font-semibold text-accent hover:underline"
            >
              All incidents
            </Link>
          }
        >
          {incidents.error ? (
            <ErrorState
              error={incidents.error}
              retry={() => incidents.mutate()}
            />
          ) : !incidents.data ? (
            <Skeleton className="m-4 h-20" />
          ) : incidents.data.items.length === 0 ? (
            <EmptyState
              title="No incidents"
              hint="Nothing has gone wrong in the projects you can see."
            />
          ) : (
            <ul className="divide-y divide-line/60">
              {incidents.data.items.map((i) => (
                <li key={i.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      href={`/incidents/${i.id}`}
                      className="truncate font-semibold hover:text-accent hover:underline"
                    >
                      {i.title}
                    </Link>
                    <Badge value={i.status} />
                  </div>
                  <p className="mt-0.5 text-[12px] text-muted">
                    {humanize(i.severity)} in {i.project.name},{' '}
                    {formatDateTime(i.startedAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Recent activity">
          {activity.error ? (
            <ErrorState
              error={activity.error}
              retry={() => activity.mutate()}
            />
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
                    {a.actor?.name ?? 'System'}, {timeAgo(a.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}
