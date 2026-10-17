'use client';

import { ArrowUpRight, Server as ServerIcon } from 'lucide-react';
import Link from 'next/link';
import useSWR from 'swr';
import { fetcher, withQuery } from '@/lib/api';
import { percent, ramLabel } from '@/lib/format';
import type { Fleet, MetricHistory, Server } from '@/lib/types';
import { ChartLegend, MetricChart, type Series } from './charts';
import { FleetStrip } from './fleet-strip';
import { Badge } from './ui/badge';
import { buttonClass } from './ui/button';
import { ErrorState, Skeleton } from './ui/feedback';

type FleetServer = Fleet['servers'][number];

const GRADIENTS = ['var(--tile-orange)', 'var(--tile-violet)', 'var(--tile-blue)', 'var(--tile-amber)'];

/** Stable colour per name, so a server keeps its "poster" colour everywhere. */
export function gradientFor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return GRADIENTS[h % GRADIENTS.length];
}

/** Large colour tile with an oversized glyph breaking out of the corner (the reference's hero tiles). */
export function Tile({
  href,
  title,
  detail,
  icon: Icon,
  gradient,
  dark,
}: {
  href: string;
  title: string;
  detail: string;
  icon: typeof ServerIcon;
  gradient: string;
  dark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group relative isolate block h-[150px] min-w-[210px] overflow-hidden rounded-3xl p-5 transition-transform hover:-translate-y-0.5 ${dark ? 'text-[#2b1d00]' : 'text-white'}`}
      style={{ background: gradient }}
    >
      <span aria-hidden className="absolute -right-6 -bottom-10 -z-10 size-40 rotate-12 rounded-[34px] bg-white/15" />
      <span aria-hidden className="absolute top-8 right-14 -z-10 size-20 -rotate-6 rounded-3xl bg-black/10" />
      <Icon aria-hidden strokeWidth={1.4} className="absolute -top-2 right-2 size-[92px] rotate-12 drop-shadow-[0_10px_14px_rgba(0,0,0,0.3)]" />
      <span className={`grid size-9 place-items-center rounded-full ${dark ? 'bg-[#2b1d00] text-white' : 'bg-white text-[#2b1d6b]'}`}>
        <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
      </span>
      <span className="absolute bottom-4 left-5 block">
        <span className="block text-[18px] leading-tight font-extrabold">{title}</span>
        <span className={`block text-[12px] font-semibold ${dark ? 'text-[#2b1d00]/80' : 'text-white/85'}`}>{detail}</span>
      </span>
    </Link>
  );
}

/** Compact "last played"-style row item for servers that need attention. */
export function AttentionItem({ server }: { server: FleetServer }) {
  const tone = server.status === 'OFFLINE' || server.status === 'CRITICAL' ? 'var(--crit)' : server.status === 'WARNING' ? 'var(--warn)' : 'var(--muted)';
  return (
    <Link href={`/servers/${server.serverId}`} className="flex items-center gap-3 rounded-2xl p-2 pr-4 transition-colors hover:bg-raised/70">
      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: `color-mix(in srgb, ${tone} 22%, transparent)`, color: tone }}>
        <ServerIcon className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-bold">{server.name}</span>
        <span className="block truncate text-[12px] text-muted">
          {server.status.charAt(0) + server.status.slice(1).toLowerCase()} · {percent(server.availability, 0)} reachable
        </span>
      </span>
    </Link>
  );
}

/** Poster-style server card: coloured artwork, status, availability heartbeat and a title under it. */
export function ServerPoster({ server, selected, onSelect }: { server: FleetServer; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`group w-[190px] shrink-0 snap-start rounded-3xl p-1.5 text-left transition-all ${selected ? 'bg-raised ring-2 ring-accent' : 'hover:bg-raised/60'}`}
    >
      <span className="relative isolate block h-[128px] overflow-hidden rounded-[20px] p-3 text-white" style={{ background: gradientFor(server.name) }}>
        <span aria-hidden className="absolute -right-5 -bottom-8 -z-10 size-28 rotate-12 rounded-[26px] bg-white/15" />
        <ServerIcon aria-hidden strokeWidth={1.3} className="absolute -top-1 -right-1 size-20 rotate-12 opacity-90 drop-shadow-lg" />
        <Badge value={server.status} onArt />
        <span className="absolute right-3 bottom-8 left-3 truncate text-[12px] font-bold text-white/90 drop-shadow">
          {server.project.name} / {server.environment}
        </span>
        <span className="absolute right-3 bottom-3 left-3 block rounded-md bg-black/25 p-1 backdrop-blur-sm">
          <FleetStrip cells={server.strip} name={server.name} compact />
        </span>
      </span>
      <span className={`mt-1.5 block truncate rounded-xl px-2 py-1.5 text-center text-[13px] font-bold ${selected ? 'bg-accent-solid text-white' : ''}`}>{server.name}</span>
    </button>
  );
}

/** Circular gauge like the reference's rating rings. */
export function Ring({ value, label, caption }: { value: number | null; label: string; caption: string }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const v = value === null ? 0 : Math.max(0, Math.min(100, value));
  const color = value === null ? 'var(--line)' : label === 'Uptime' ? (v >= 99 ? 'var(--ok)' : v >= 50 ? 'var(--warn)' : 'var(--crit)') : v >= 90 ? 'var(--crit)' : v >= 80 ? 'var(--warn)' : 'var(--accent)';
  return (
    <div className="flex flex-col items-center gap-1.5" role="img" aria-label={`${caption}: ${value === null ? 'no data' : `${value.toFixed(0)} percent`}`}>
      <svg viewBox="0 0 60 60" className="size-[60px] -rotate-90">
        <circle cx="30" cy="30" r={r} fill="none" stroke="var(--line)" strokeWidth="5" />
        <circle cx="30" cy="30" r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} />
        <text x="30" y="30" textAnchor="middle" dominantBaseline="central" transform="rotate(90 30 30)" fill="var(--fg)" fontSize="14" fontWeight="800">
          {value === null ? '-' : v.toFixed(0)}
        </text>
      </svg>
      <span className="text-[12px] font-semibold text-muted">{caption}</span>
    </div>
  );
}

const PANEL_SERIES: Series[] = [
  { key: 'cpu', label: 'CPU', color: 'var(--accent)' },
  { key: 'memory', label: 'Memory', color: 'var(--warn)' },
];

interface Latest {
  latest: { cpuUsage: number; memoryUsage: number; isAvailable: boolean } | null;
  availability24h: number | null;
}

/** Right-hand detail panel of the dashboard: the server picked in the card row. */
export function ServerPanel({ serverId }: { serverId: string | undefined }) {
  const opts = { refreshInterval: 15_000, keepPreviousData: true };
  const server = useSWR<Server>(serverId ? `/servers/${serverId}` : null, fetcher, opts);
  const latest = useSWR<Latest>(serverId ? `/monitoring/servers/${serverId}/latest` : null, fetcher, opts);
  const history = useSWR<MetricHistory>(serverId ? withQuery(`/monitoring/servers/${serverId}/metrics`, { range: '6h', points: 48 }) : null, fetcher, opts);

  const shell = 'rounded-3xl bg-raised/70 p-5 xl:sticky xl:top-20 xl:self-start';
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
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="mt-4 h-5 w-2/3" />
        <Skeleton className="mt-3 h-24" />
      </aside>
    );
  }
  const s = server.data;
  const l = latest.data?.latest;
  return (
    <aside className={shell} aria-label="Server details">
      <div className="relative isolate h-32 overflow-hidden rounded-2xl p-4 text-white" style={{ background: gradientFor(s.name) }}>
        <span aria-hidden className="absolute -right-6 -bottom-10 -z-10 size-36 rotate-12 rounded-[30px] bg-white/15" />
        <ServerIcon aria-hidden strokeWidth={1.3} className="absolute -top-1 right-1 size-24 rotate-12 opacity-90 drop-shadow-lg" />
        <Badge value={s.status} onArt />
      </div>
      <h2 className="mt-4 text-[19px] leading-tight font-extrabold">{s.name}</h2>
      <p className="text-[12px] text-muted">
        {s.environment.project.name} / {s.environment.name}
      </p>

      <h3 className="mt-5 mb-1.5 text-[13px] font-bold">About</h3>
      <p className="text-[12.5px] leading-relaxed text-muted">
        {s.provider.replace('_', ' ').toLowerCase()} · {s.region} · {s.ipAddress}
        <br />
        {s.cpuCores} vCPU · {ramLabel(s.ramMb)} memory · {s.storageGb} GB storage · {s._count.applications} application{s._count.applications === 1 ? '' : 's'}
      </p>

      <h3 className="mt-5 mb-3 text-[13px] font-bold">Right now</h3>
      <div className="grid grid-cols-3 gap-2">
        <Ring value={l?.isAvailable ? l.cpuUsage : null} label="CPU" caption="CPU" />
        <Ring value={l?.isAvailable ? l.memoryUsage : null} label="Memory" caption="Memory" />
        <Ring value={latest.data?.availability24h ?? null} label="Uptime" caption="Uptime 24 h" />
      </div>

      <div className="mt-5 flex items-center justify-between">
        <h3 className="text-[13px] font-bold">Last 6 hours</h3>
        <ChartLegend series={PANEL_SERIES} />
      </div>
      <div className="mt-2 overflow-hidden rounded-2xl bg-canvas/60 p-2">
        {history.data && history.data.points.length > 0 ? (
          <MetricChart points={history.data.points} series={PANEL_SERIES} range="6h" height={140} />
        ) : history.data ? (
          <p className="py-10 text-center text-muted">No samples yet.</p>
        ) : (
          <Skeleton className="h-[140px]" />
        )}
      </div>

      <Link href={`/servers/${s.id}`} className={`${buttonClass('primary')} mt-5 w-full`}>
        Open server
      </Link>
    </aside>
  );
}
