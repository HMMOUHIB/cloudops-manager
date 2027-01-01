'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CrudPage } from '@/components/crud-page';
import { Badge } from '@/components/ui/badge';
import { canWrite, useMe } from '@/lib/auth';
import { percent, ramLabel } from '@/lib/format';
import { PROVIDER, SERVER_STATUS, SIM_PROFILE } from '@/lib/options';
import type { Environment, Server } from '@/lib/types';

const providerLabel = (v: string) => PROVIDER.find((p) => p.value === v)?.label ?? v;

function ServersList() {
  const { user } = useMe();
  const write = canWrite(user?.role);
  const params = useSearchParams();
  const initialFilters = Object.fromEntries(['projectId', 'status', 'environmentId'].flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : [])));
  return (
    <CrudPage<Server>
      title="Servers"
      description="Virtual machines and VPS across your providers, with their latest simulated load."
      path="/servers"
      entity="server"
      defaultSort={{ sortBy: 'name', order: 'asc' }}
      searchPlaceholder="Search by name, IP address or region"
      canCreate={write}
      canEdit={write}
      canDelete={write}
      refreshInterval={15_000}
      initialFilters={initialFilters}
      rowHref={(s) => `/servers/${s.id}`}
      emptyHint="Register a VPS or VM to start monitoring it."
      columns={[
        { header: 'Name', sortKey: 'name', cell: (s) => s.name },
        { header: 'Status', sortKey: 'status', cell: (s) => <Badge value={s.status} /> },
        { header: 'Provider', sortKey: 'provider', cell: (s) => `${providerLabel(s.provider)} · ${s.region}` },
        { header: 'Environment', cell: (s) => `${s.environment.project.name} / ${s.environment.name}` },
        { header: 'Resources', cell: (s) => `${s.cpuCores} vCPU · ${ramLabel(s.ramMb)} · ${s.storageGb} GB` },
        {
          header: 'CPU / memory',
          cell: (s) => (s.latestMetric?.isAvailable ? `${percent(s.latestMetric.cpuUsage, 0)} / ${percent(s.latestMetric.memoryUsage, 0)}` : <span className="text-muted">{s.latestMetric ? 'Unreachable' : 'No data'}</span>),
        },
      ]}
      fields={[
        { name: 'environmentId', label: 'Environment', type: 'select', required: true, mode: 'create', optionsFrom: { path: '/environments', label: (e: Environment) => `${e.project.name} / ${e.name}` } },
        { name: 'name', label: 'Name', type: 'text', required: true, placeholder: 'web-01' },
        { name: 'provider', label: 'Provider', type: 'select', required: true, options: PROVIDER },
        { name: 'region', label: 'Region', type: 'text', required: true, placeholder: 'eu-west-3' },
        { name: 'cpuCores', label: 'vCPU cores', type: 'number', required: true, min: 1, max: 512, defaultValue: '2' },
        { name: 'ramMb', label: 'RAM (MB)', type: 'number', required: true, min: 128, defaultValue: '4096' },
        { name: 'storageGb', label: 'Storage (GB)', type: 'number', required: true, min: 1, defaultValue: '80' },
        { name: 'ipAddress', label: 'IP address', type: 'text', required: true, placeholder: '10.0.0.10' },
        { name: 'status', label: 'Status', type: 'select', required: true, mode: 'edit', options: SERVER_STATUS, hint: 'Monitoring recalculates this automatically. Maintenance pauses sampling.' },
        { name: 'simulationProfile', label: 'Simulated scenario', type: 'select', required: true, options: SIM_PROFILE, defaultValue: 'NORMAL', hint: 'Simulation only: decides what the simulated metrics look like.' },
      ]}
      filters={[
        { name: 'projectId', label: 'Project', optionsFrom: { path: '/projects' } },
        { name: 'status', label: 'Status', options: SERVER_STATUS },
        { name: 'provider', label: 'Provider', options: PROVIDER },
      ]}
    />
  );
}

export default function ServersPage() {
  return (
    <Suspense>
      <ServersList />
    </Suspense>
  );
}
