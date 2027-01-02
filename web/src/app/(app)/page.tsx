'use client';

import Link from 'next/link';
import useSWR from 'swr';
import { Load, PageTitle, Status, time } from '@/components/ui';
import { fetcher } from '@/lib/api';
import type { Dashboard } from '@/lib/types';

const percent = (value: number | null) => (value === null ? 'No data' : `${value}%`);

export default function DashboardPage() {
  const { data, error, isLoading } = useSWR<Dashboard>('dashboard', fetcher, { refreshInterval: 15_000 });

  const counters = data && [
    { label: 'Projects', value: data.projects, href: '/projects' },
    { label: 'Servers', value: data.servers, href: '/servers' },
    { label: 'Applications', value: data.applications, href: '/applications' },
    { label: 'Open alerts', value: data.openAlerts, href: '/alerts' },
    { label: 'Active incidents', value: data.activeIncidents, href: '/incidents' },
  ];

  return (
    <>
      <PageTitle title="Dashboard" />
      <Load error={error} isLoading={isLoading}>
        {data && (
          <div className="space-y-8">
            <dl className="panel grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
              {counters?.map((counter) => (
                <Link key={counter.label} href={counter.href} className="p-5 hover:bg-raised">
                  <dt className="text-sm text-muted">{counter.label}</dt>
                  <dd className="title mt-2">{counter.value}</dd>
                </Link>
              ))}
            </dl>

            <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
              <section>
                <h2 className="subtitle mb-4">Servers by status</h2>
                <ul className="panel divide-y divide-line">
                  {Object.entries(data.serversByStatus).map(([status, count]) => (
                    <li key={status} className="flex justify-between px-4 py-3">
                      <Status value={status} /> {count}
                    </li>
                  ))}
                  <li className="flex justify-between px-4 py-3">
                    <span className="text-muted">Average CPU, last hour</span> {percent(data.averageCpu)}
                  </li>
                  <li className="flex justify-between px-4 py-3">
                    <span className="text-muted">Average memory, last hour</span> {percent(data.averageMemory)}
                  </li>
                </ul>
              </section>

              <section>
                <h2 className="subtitle mb-4">Latest alerts</h2>
                <Load isLoading={false} isEmpty={!data.latestAlerts.length} empty="No alert so far.">
                  <ul className="panel divide-y divide-line">
                    {data.latestAlerts.map((alert) => (
                      <li key={alert.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-4 py-3">
                        <span>
                          <Link href={`/servers/${alert.server.id}`} className="font-semibold hover:underline">
                            {alert.server.name}
                          </Link>{' '}
                          {alert.message}
                        </span>
                        <span className="flex gap-4 text-sm text-muted">
                          {time(alert.createdAt)}
                          <Status value={alert.resolvedAt ? 'RESOLVED' : alert.rule.severity} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </Load>
              </section>
            </div>
          </div>
        )}
      </Load>
    </>
  );
}
