'use client';

import Link from 'next/link';
import { useState } from 'react';
import useSWR from 'swr';
import { ErrorMessage, Load, PageTitle, Status, time } from '@/components/ui';
import { fetcher, send } from '@/lib/api';
import type { Incident, Page } from '@/lib/types';
import { useRole } from '@/lib/use-role';

export default function IncidentsPage() {
  const { canWrite } = useRole();
  const [status, setStatus] = useState('');
  const [failure, setFailure] = useState<Error>();
  const { data, error, isLoading, mutate } = useSWR<Page<Incident>>(
    `incidents?limit=50${status && `&status=${status}`}`,
    fetcher,
    { refreshInterval: 15_000, keepPreviousData: true },
  );

  async function change(incident: Incident, next: string) {
    setFailure(undefined);
    try {
      await send('PATCH', `incidents/${incident.id}`, { status: next });
    } catch (cause) {
      setFailure(cause as Error);
    }
    await mutate();
  }

  return (
    <>
      <PageTitle title="Incidents">
        <select
          aria-label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="field max-w-40"
        >
          <option value="">All</option>
          <option value="OPEN">Open</option>
          <option value="INVESTIGATING">Investigating</option>
          <option value="RESOLVED">Resolved</option>
        </select>
      </PageTitle>
      {failure && <ErrorMessage error={failure} />}

      <Load
        error={error}
        isLoading={isLoading}
        isEmpty={data?.total === 0}
        empty="No incident. A critical alert opens one by itself."
      >
        <ul className="panel divide-y divide-line">
          {data?.items.map((incident) => (
            <li key={incident.id} className="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
              <div>
                <p>
                  <Link href={`/servers/${incident.server.id}`} className="font-semibold hover:underline">
                    {incident.server.name}
                  </Link>{' '}
                  {incident.title}
                </p>
                <p className="mt-1 text-sm text-muted">
                  Opened {time(incident.createdAt)}
                  {incident.resolvedAt && `, resolved ${time(incident.resolvedAt)}`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Status value={incident.status} />
                {canWrite && incident.status === 'OPEN' && (
                  <button onClick={() => change(incident, 'INVESTIGATING')} className="button">
                    Start investigating
                  </button>
                )}
                {canWrite && incident.status !== 'RESOLVED' && (
                  <button onClick={() => change(incident, 'RESOLVED')} className="button">
                    Mark as resolved
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Load>
    </>
  );
}
