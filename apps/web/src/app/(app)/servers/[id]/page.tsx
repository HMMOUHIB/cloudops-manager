'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import useSWR from 'swr';
import { ServerMetrics } from '@/components/server-metrics';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Select } from '@/components/ui/form';
import { DescriptionList, PageHeader, Section } from '@/components/ui/page';
import { useToast } from '@/components/ui/toast';
import { fetcher, patch, post } from '@/lib/api';
import { canWrite, useMe } from '@/lib/auth';
import { formatDateTime, ramLabel, timeAgo } from '@/lib/format';
import { PROVIDER, SIM_PROFILE } from '@/lib/options';
import type { Alert, Application, Page, Server } from '@/lib/types';

export default function ServerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useMe();
  const write = canWrite(user?.role);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const server = useSWR<Server>(`/servers/${id}`, fetcher, { refreshInterval: 15_000 });
  const apps = useSWR<Page<Application>>(`/applications?serverId=${id}&limit=50`, fetcher);
  const alerts = useSWR<Page<Alert>>(`/alerts?serverId=${id}&limit=5&sortBy=triggeredAt&order=desc`, fetcher, { refreshInterval: 15_000 });

  if (server.error) return <ErrorState error={server.error} retry={() => server.mutate()} />;
  if (!server.data) return <Skeleton className="h-64" />;
  const s = server.data;

  const act = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(done);
      await Promise.all([server.mutate(), alerts.mutate()]);
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  };
  const inMaintenance = s.status === 'MAINTENANCE';

  return (
    <>
      <PageHeader
        title={s.name}
        description={`${s.environment.project.name} / ${s.environment.name} · ${PROVIDER.find((p) => p.value === s.provider)?.label} ${s.region}`}
        actions={
          <>
            <Badge value={s.status} />
            {write && (
              <>
                <Button loading={busy} disabled={inMaintenance} onClick={() => act(() => post(`/monitoring/servers/${id}/sample`), 'Sample taken')}>
                  Take a sample now
                </Button>
                <Button
                  loading={busy}
                  onClick={() => act(() => patch(`/servers/${id}`, { status: inMaintenance ? 'HEALTHY' : 'MAINTENANCE' }), inMaintenance ? 'Server back in service' : 'Server in maintenance')}
                >
                  {inMaintenance ? 'End maintenance' : 'Start maintenance'}
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Section title="Details">
          <DescriptionList
            items={[
              ['IP address', s.ipAddress],
              ['vCPU', s.cpuCores],
              ['Memory', ramLabel(s.ramMb)],
              ['Storage', `${s.storageGb} GB`],
              ['Registered', formatDateTime(s.createdAt)],
              ['Applications', s._count.applications],
            ]}
          />
          {write && (
            <div className="border-t border-line p-4">
              <label htmlFor="scenario" className="text-[13px] font-medium">
                Simulated scenario
              </label>
              <p className="mb-2 text-[12px] text-muted">Simulation only: changes what the generated metrics of this server look like. Useful to demonstrate alerts.</p>
              <Select
                id="scenario"
                value={s.simulationProfile}
                disabled={busy}
                onChange={(e) => act(() => patch(`/servers/${id}`, { simulationProfile: e.target.value }), 'Scenario changed, take a sample to see its effect')}
              >
                {SIM_PROFILE.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </Section>

        <div className="flex flex-col gap-6">
          <Section title="Applications" actions={<Link href="/applications" className="text-[13px] text-accent hover:underline">All applications</Link>}>
            {apps.error ? (
              <ErrorState error={apps.error} retry={() => apps.mutate()} />
            ) : !apps.data ? (
              <Skeleton className="m-4 h-16" />
            ) : apps.data.items.length === 0 ? (
              <EmptyState title="No application on this server" />
            ) : (
              <ul className="divide-y divide-line/60">
                {apps.data.items.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <Link href={`/applications/${a.id}`} className="font-medium hover:text-accent hover:underline">
                      {a.name} <span className="font-normal text-muted">v{a.version}</span>
                    </Link>
                    <Badge value={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Latest alerts" actions={<Link href={`/alerts?serverId=${id}`} className="text-[13px] text-accent hover:underline">All alerts</Link>}>
            {alerts.error ? (
              <ErrorState error={alerts.error} retry={() => alerts.mutate()} />
            ) : !alerts.data ? (
              <Skeleton className="m-4 h-16" />
            ) : alerts.data.items.length === 0 ? (
              <EmptyState title="No alert on this server" />
            ) : (
              <ul className="divide-y divide-line/60">
                {alerts.data.items.map((a) => (
                  <li key={a.id} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <p>{a.message}</p>
                      <Badge value={a.status} />
                    </div>
                    <p className="text-[12px] text-muted">{timeAgo(a.triggeredAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <div className="mt-8">
        <ServerMetrics serverId={id} />
      </div>
    </>
  );
}
