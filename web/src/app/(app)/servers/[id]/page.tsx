'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import useSWR from 'swr';
import { MetricChart } from '@/components/metric-chart';
import { label, Load, PageTitle, Status } from '@/components/ui';
import { fetcher } from '@/lib/api';
import type { MetricHistory, Server } from '@/lib/types';

export default function ServerPage() {
  const { id } = useParams<{ id: string }>();
  const [hours, setHours] = useState(1);
  const options = { refreshInterval: 15_000, keepPreviousData: true };
  const server = useSWR<Server>(`servers/${id}`, fetcher, options);
  const metrics = useSWR<MetricHistory>(`metrics?serverId=${id}&hours=${hours}`, fetcher, options);

  const facts = server.data && [
    ['Provider', `${label(server.data.provider)}, ${server.data.region}`],
    ['IP address', server.data.ipAddress],
    ['Resources', `${server.data.cpuCores} vCPU, ${server.data.ramGb} GB RAM`],
    ['Average CPU', `${metrics.data?.averageCpu ?? '-'}%`],
    ['Average memory', `${metrics.data?.averageMemory ?? '-'}%`],
    ['Availability', `${metrics.data?.availability ?? '-'}%`],
  ];

  return (
    <Load error={server.error} isLoading={server.isLoading}>
      {server.data && (
        <>
          <PageTitle title={server.data.name}>
            <Status value={server.data.status} />
          </PageTitle>

          <dl className="panel mb-8 grid grid-cols-2 gap-5 p-5 lg:grid-cols-3">
            {facts?.map(([name, value]) => (
              <div key={name}>
                <dt className="text-sm text-muted">{name}</dt>
                <dd className="mt-1 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="subtitle">CPU and memory</h2>
            <select
              aria-label="Period"
              value={hours}
              onChange={(event) => setHours(Number(event.target.value))}
              className="field max-w-44"
            >
              <option value={1}>Last hour</option>
              <option value={6}>Last 6 hours</option>
              <option value={24}>Last 24 hours</option>
              <option value={168}>Last 7 days</option>
            </select>
          </div>
          <Load
            error={metrics.error}
            isLoading={metrics.isLoading}
            isEmpty={metrics.data?.items.length === 0}
            empty="No measure in this period."
          >
            <div className="panel p-4">{metrics.data && <MetricChart items={metrics.data.items} />}</div>
          </Load>
          <p className="mt-3 text-sm text-muted">Simulated measures, taken every 30 seconds.</p>
        </>
      )}
    </Load>
  );
}
