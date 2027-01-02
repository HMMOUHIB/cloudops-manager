'use client';

import Link from 'next/link';
import useSWR from 'swr';
import { fetcher } from '@/lib/api';
import type { MetricHistory, Server } from '@/lib/types';
import { Art, artForServer } from './art';
import { MetricChart } from './metric-chart';
import { label, Load, Status } from './ui';

function Gauge({ name, value }: { name: string; value?: number }) {
  return (
    <div>
      <p className="flex items-baseline justify-between text-sm text-muted">
        {name}
        <span className={`font-display text-3xl leading-none font-extrabold italic ${value ? 'text-fg' : ''}`}>
          {value === undefined ? 'No reading' : `${Math.round(value)}%`}
        </span>
      </p>
      <div aria-hidden className="mt-1.5 h-1.5 bg-line">
        <div
          className={`h-full ${(value ?? 0) > 90 ? 'bg-crit' : (value ?? 0) > 75 ? 'bg-warn' : 'bg-fg'}`}
          style={{ width: `${value ?? 0}%` }}
        />
      </div>
    </div>
  );
}

// Details of the server picked in the 3D rack or in the list.
export function ServerPanel({ server }: { server: Server }) {
  const { data, error, isLoading } = useSWR<MetricHistory>(`metrics?serverId=${server.id}`, fetcher, {
    refreshInterval: 15_000,
  });
  const last = data?.items.at(-1);
  const reading = last?.available ? last : undefined;

  return (
    <section aria-label="Server details" className="cut glass p-5">
      <div className="flex items-center gap-3">
        <Art name={artForServer(server.name)} className="-ml-2 size-20" />
        <div className="min-w-0 space-y-2">
          <h2 className="font-display text-4xl leading-none font-extrabold break-words italic">{server.name}</h2>
          <p className="text-sm text-muted">
            {server.environment.project.name}, {server.environment.name}
          </p>
          <Status value={server.status} />
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <Gauge name="CPU" value={reading?.cpu} />
        <Gauge name="Memory" value={reading?.memory} />
      </div>
      {last && !last.available && <p className="mt-3 text-sm text-crit">Unreachable at the last sample.</p>}

      <h3 className="mt-6 mb-2 text-sm font-semibold">Last hour</h3>
      <Load error={error} isLoading={isLoading} isEmpty={data?.items.length === 0} empty="No measure yet.">
        {data && <MetricChart items={data.items} className="h-44" />}
      </Load>

      <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
        {[
          ['Provider', `${label(server.provider)}, ${server.region}`],
          ['IP address', server.ipAddress],
          ['Size', `${server.cpuCores} vCPU, ${server.ramGb} GB, ${server.storageGb} GB`],
        ].map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{name}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
      </dl>
      <Link href={`/servers/${server.id}`} className="button button-main cut mt-5 w-full">
        Open server
      </Link>
    </section>
  );
}
