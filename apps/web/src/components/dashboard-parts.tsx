'use client';

import Link from 'next/link';
import useSWR from 'swr';
import { fetcher, withQuery } from '@/lib/api';
import { humanize, percent, ramLabel } from '@/lib/format';
import type { Fleet, MetricHistory, Server } from '@/lib/types';
import { Art, artForServer } from './art';
import { ChartLegend, MetricChart, type Series } from './charts';
import { FleetStrip } from './fleet-strip';
import { Badge } from './ui/badge';
import { buttonClass } from './ui/button';
import { ErrorState, Skeleton } from './ui/feedback';

export type FleetServer = Fleet['servers'][number];

/** One sentence that says what matters now; it is the headline of the dashboard. */
export function fleetHeadline(servers: FleetServer[]): string {
  const count = (n: number, text: string) => `${n} ${n === 1 ? 'server' : 'servers'} ${text}`;
  const offline = servers.filter((s) => s.status === 'OFFLINE').length;
  const critical = servers.filter((s) => s.status === 'CRITICAL').length;
  const warning = servers.filter((s) => s.status === 'WARNING').length;
  if (servers.length === 0) return 'No servers yet';
  if (offline > 0) return count(offline, 'offline');
  if (critical > 0) return count(critical, 'in critical state');
  if (warning > 0) return count(warning, 'under strain');
  return 'Every server is fine';
}

/** A server that needs someone, in the right column. */
export function AttentionRow({ server, selected, onSelect }: { server: FleetServer; selected: boolean; onSelect: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${selected ? 'bg-raised' : 'hover:bg-raised/60'}`}
      >
        <Art name={artForServer(server.name)} className="size-12" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{server.name}</span>
          <span className="block truncate text-[13px] text-muted">
            {server.project.name}, {server.environment}
          </span>
        </span>
        <Badge value={server.status} />
      </button>
    </li>
  );
}

/** One line per server: name, availability history, status. Picking it opens it in the side panel. */
export function FleetRow({ server, selected, onSelect }: { server: FleetServer; selected: boolean; onSelect: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`grid w-full grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-2.5 text-left transition-colors md:grid-cols-[48px_minmax(0,1.1fr)_minmax(0,1.5fr)_48px_112px] ${
          selected ? 'bg-raised' : 'hover:bg-raised/60'
        }`}
      >
        <Art name={artForServer(server.name)} className="size-12" />
        <span className="min-w-0">
          <span className="block truncate font-semibold">{server.name}</span>
          <span className="block truncate text-[13px] text-muted">
            {server.project.name}, {server.environment}
          </span>
        </span>
        <span className="max-md:order-last max-md:col-span-3">
          <FleetStrip cells={server.strip} name={server.name} />
        </span>
        <span className="text-right text-[13px] text-muted max-md:hidden">{percent(server.availability, 0)}</span>
        <span className="justify-self-end">
          <Badge value={server.status} />
        </span>
      </button>
    </li>
  );
}

/** Current load as a labelled bar; the colour changes only past the warning thresholds. */
function Load({ label, value }: { label: string; value: number | null }) {
  const v = value === null ? 0 : Math.max(0, Math.min(100, value));
  const color = v >= 90 ? 'var(--crit)' : v >= 80 ? 'var(--warn)' : 'var(--fg)';
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[13px] text-muted">{label}</span>
        <span className="font-display text-[28px] leading-none font-extrabold italic" style={{ color: value === null ? 'var(--muted)' : color }}>
          {value === null ? 'No reading' : percent(value, 0)}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 bg-line" aria-hidden>
        <div className="h-full" style={{ width: `${v}%`, background: color }} />
      </div>
    </div>
  );
}

const PANEL_SERIES: Series[] = [
  { key: 'cpu', label: 'CPU', color: 'var(--brand)' },
  { key: 'memory', label: 'Memory', color: 'var(--moon)' },
];

interface Latest {
  latest: { cpuUsage: number; memoryUsage: number; isAvailable: boolean } | null;
  availability24h: number | null;
}

/** Detail panel of the dashboard: the server picked in the eclipse or in one of the lists. */
export function ServerPanel({ serverId }: { serverId: string | undefined }) {
  const opts = { refreshInterval: 15_000, keepPreviousData: true };
  const server = useSWR<Server>(serverId ? `/servers/${serverId}` : null, fetcher, opts);
  const latest = useSWR<Latest>(serverId ? `/monitoring/servers/${serverId}/latest` : null, fetcher, opts);
  const history = useSWR<MetricHistory>(serverId ? withQuery(`/monitoring/servers/${serverId}/metrics`, { range: '6h', points: 48 }) : null, fetcher, opts);

  const shell = 'cut glass border border-line p-5';
  if (!serverId) {
    return (
      <aside className={shell} aria-label="Server details">
        <p className="py-10 text-center text-muted">Pick a server to see its details here.</p>
      </aside>
    );
  }
  if (server.error) {
    return (
      <aside className={shell} aria-label="Server details">
        <ErrorState error={server.error} retry={() => server.mutate()} />
      </aside>
    );
  }
  if (!server.data) {
    return (
      <aside className={shell} aria-label="Server details" role="status">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="mt-4 h-16" />
        <Skeleton className="mt-4 h-36" />
      </aside>
    );
  }
  const s = server.data;
  const l = latest.data?.latest;
  const facts: [string, string][] = [
    ['Provider', `${humanize(s.provider)}, ${s.region}`],
    ['IP address', s.ipAddress],
    ['Size', `${s.cpuCores} vCPU, ${ramLabel(s.ramMb)}, ${s.storageGb} GB`],
    ['Applications', String(s._count.applications)],
  ];
  return (
    <aside className={shell} aria-label="Server details">
      <div className="flex items-center gap-3">
        <Art name={artForServer(s.name)} className="-ml-2 size-20" />
        <div className="min-w-0">
          <h2 className="font-display text-[32px] leading-[0.9] font-extrabold break-words italic">{s.name}</h2>
          <p className="mt-1.5 mb-2 text-[13px] text-muted">
            {s.environment.project.name}, {s.environment.name}
          </p>
          <Badge value={s.status} />
        </div>
      </div>

      <div className="mt-6 grid gap-4">
        <Load label="CPU" value={l?.isAvailable ? l.cpuUsage : null} />
        <Load label="Memory" value={l?.isAvailable ? l.memoryUsage : null} />
      </div>
      {l && !l.isAvailable && <p className="mt-3 text-[13px] text-crit">Unreachable at the last sample.</p>}

      <div className="mt-7 flex items-center justify-between">
        <h3 className="text-[14px] font-semibold">Last 6 hours</h3>
        <ChartLegend series={PANEL_SERIES} />
      </div>
      <div className="mt-2 -ml-2">
        {history.data && history.data.points.length > 0 ? (
          <MetricChart points={history.data.points} series={PANEL_SERIES} range="6h" height={150} />
        ) : history.data ? (
          <p className="py-10 text-center text-muted">No samples yet.</p>
        ) : (
          <Skeleton className="h-[150px]" />
        )}
      </div>

      <dl className="mt-5 divide-y divide-line border-y border-line text-[13px]">
        {facts.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right">{v}</dd>
          </div>
        ))}
      </dl>

      <Link href={`/servers/${s.id}`} className={`${buttonClass('primary')} mt-5 w-full`}>
        Open server
      </Link>
    </aside>
  );
}
