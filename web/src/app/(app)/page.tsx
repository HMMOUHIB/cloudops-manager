'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { Art, type ArtName, artForServer } from '@/components/art';
import { FleetRack } from '@/components/fleet-rack';
import { ServerPanel } from '@/components/server-panel';
import { Load, Status, time } from '@/components/ui';
import { fetcher } from '@/lib/api';
import type { Dashboard, Page, Server } from '@/lib/types';

// The most serious state comes first.
const ORDER = ['OFFLINE', 'CRITICAL', 'WARNING', 'MAINTENANCE', 'HEALTHY'];

const percent = (value: number | null) => (value === null ? '-' : `${value}%`);

// One sentence that says what matters now.
function headline(servers: Server[]) {
  const count = (status: string) => servers.filter((server) => server.status === status).length;
  const say = (total: number, text: string) => `${total} ${total === 1 ? 'server' : 'servers'} ${text}`;

  if (servers.length === 0) return 'No servers yet';
  if (count('OFFLINE')) return say(count('OFFLINE'), 'offline');
  if (count('CRITICAL')) return say(count('CRITICAL'), 'in critical state');
  if (count('WARNING')) return say(count('WARNING'), 'under strain');
  return 'Every server is fine';
}

function LiveClock({ since }: { since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const age = Math.max(0, Math.round((now - since) / 1000));

  return (
    <p className="cut ml-auto flex h-11 items-center gap-2 border border-line bg-canvas/80 px-4 text-sm font-semibold">
      <span aria-hidden className="live-dot size-2 bg-brand" />
      Live, updated {age < 2 ? 'now' : `${age} s ago`}
    </p>
  );
}

interface FigureProps {
  href: string;
  art: ArtName;
  name: string;
  value: string | number;
  detail: string;
  alarm?: boolean;
}

function Figure({ href, art, name, value, detail, alarm }: FigureProps) {
  const muted = alarm ? 'text-white/90' : 'text-muted';
  return (
    <Link
      href={href}
      className={`cut group flex min-h-29 min-w-0 items-center gap-2 p-3 ${
        alarm ? 'border border-accent/50 bg-gradient-to-br from-[#d00034] to-[#5d041c]' : 'glass hover:border-muted'
      }`}
    >
      <Art
        name={art}
        className="size-20 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 max-sm:size-14"
      />
      <span className="min-w-0">
        <span className={`block text-sm leading-tight ${muted}`}>{name}</span>
        <span className="block font-display text-5xl leading-none font-extrabold italic max-sm:text-4xl">{value}</span>
        <span className={`block text-xs ${muted}`}>{detail}</span>
      </span>
    </Link>
  );
}

export default function DashboardPage() {
  const [projectId, setProjectId] = useState('');
  const [picked, setPicked] = useState<string>();
  const [stamp, setStamp] = useState(0);
  const options = { refreshInterval: 15_000, keepPreviousData: true };
  const { data: summary, error, isLoading } = useSWR<Dashboard>('dashboard', fetcher, options);
  const fleet = useSWR<Page<Server>>('servers?limit=100', fetcher, {
    ...options,
    onSuccess: () => setStamp(Date.now()),
  });

  const all = fleet.data?.items ?? [];
  const projects = new Map(all.map(({ environment }) => [environment.project.id, environment.project.name]));
  const servers = all
    .filter((server) => !projectId || server.environment.project.id === projectId)
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  const attention = servers.filter((server) => server.status !== 'HEALTHY');
  const selected = servers.find((server) => server.id === picked) ?? servers[0];

  return (
    <Load error={error ?? fleet.error} isLoading={isLoading || fleet.isLoading}>
      {summary && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_350px]">
          <div className="min-w-0 space-y-5">
            <section aria-label="Overview" className="cut flare relative isolate h-[600px] overflow-hidden border border-line">
              {servers.length > 0 ? (
                <FleetRack servers={servers} selectedId={selected?.id} onSelect={setPicked} stamp={stamp} />
              ) : (
                <Art name="server" className="absolute top-[40%] left-1/2 size-56 -translate-1/2" />
              )}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-canvas via-canvas/70 to-transparent"
              />
              <div className="absolute inset-x-0 top-0 flex flex-wrap gap-2 p-5">
                <select
                  aria-label="Project"
                  value={projectId}
                  onChange={(event) => setProjectId(event.target.value)}
                  className="field max-w-44"
                >
                  <option value="">All projects</option>
                  {[...projects].map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
                {stamp > 0 && <LiveClock since={stamp} />}
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-8 p-6">
                <div>
                  <h1
                    aria-live="polite"
                    className="font-display text-[clamp(3rem,5.6vw,5.75rem)] leading-[0.82] font-black uppercase italic"
                  >
                    {headline(servers)}
                  </h1>
                  <p className="mt-3">
                    {attention.length > 0
                      ? `${attention.length} of ${servers.length} servers need a look. The rest are healthy.`
                      : servers.length > 0
                        ? `All ${servers.length} servers answer and stay under their limits.`
                        : 'Add an environment, then a server, to see it here.'}
                  </p>
                </div>
                <p className="shrink-0 text-right text-sm max-sm:hidden">
                  <span className="block font-display text-5xl leading-none font-extrabold italic">
                    {percent(summary.availability)}
                  </span>
                  available, last hour
                </p>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3 2xl:grid-cols-4">
              <Figure
                href="/alerts"
                art="bell"
                name="Open alerts"
                value={summary.openAlerts}
                detail={`${summary.criticalAlerts} critical`}
                alarm={summary.criticalAlerts > 0}
              />
              <Figure
                href="/incidents"
                art="siren"
                name="Active incidents"
                value={summary.activeIncidents}
                detail="Open or investigating"
              />
              <Figure
                href="/applications"
                art="container"
                name="Apps running"
                value={`${summary.runningApplications}/${summary.applications}`}
                detail={`On ${summary.servers} servers`}
              />
              <Figure
                href="/servers"
                art="chip"
                name="Average CPU"
                value={percent(summary.averageCpu)}
                detail={`Memory ${percent(summary.averageMemory)}, last hour`}
              />
            </div>

            <section className="cut glass">
              <h2 className="border-b border-line px-5 py-3.5 font-bold">Latest alerts</h2>
              {summary.latestAlerts.length === 0 && <p className="p-5 text-muted">No alert so far.</p>}
              <ul className="divide-y divide-line">
                {summary.latestAlerts.map((alert) => (
                  <li key={alert.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-2.5">
                    <Art name={artForServer(alert.server.name)} className="size-10" />
                    <Link href={`/servers/${alert.server.id}`} className="font-semibold hover:underline">
                      {alert.server.name}
                    </Link>
                    <span className="mr-auto">{alert.message}</span>
                    <span className="text-sm text-muted">{time(alert.createdAt)}</span>
                    <Status value={alert.resolvedAt ? 'RESOLVED' : alert.rule.severity} />
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="min-w-0 space-y-5">
            <section className="cut glass">
              <h2 className="border-b border-line px-5 py-3.5 font-bold">Needs attention</h2>
              {attention.length === 0 && <p className="p-5 text-muted">Nothing needs you.</p>}
              <ul className="divide-y divide-line">
                {attention.slice(0, 5).map((server) => (
                  <li key={server.id}>
                    <button
                      onClick={() => setPicked(server.id)}
                      aria-pressed={server.id === selected?.id}
                      className={`flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left ${
                        server.id === selected?.id ? 'bg-raised' : 'hover:bg-raised/60'
                      }`}
                    >
                      <Art name={artForServer(server.name)} className="size-12" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{server.name}</span>
                        <span className="block truncate text-sm text-muted">
                          {server.environment.project.name}, {server.environment.name}
                        </span>
                      </span>
                      <Status value={server.status} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
            {selected && <ServerPanel key={selected.id} server={selected} />}
          </div>
        </div>
      )}
    </Load>
  );
}
