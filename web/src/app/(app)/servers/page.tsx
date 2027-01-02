'use client';

import Link from 'next/link';
import { CrudPage } from '@/components/crud-page';
import { label, Status } from '@/components/ui';
import type { Server } from '@/lib/types';
import { useRole } from '@/lib/use-role';

const STATUSES = ['HEALTHY', 'WARNING', 'CRITICAL', 'OFFLINE', 'MAINTENANCE'];

export default function ServersPage() {
  const { canWrite } = useRole();
  return (
    <CrudPage<Server>
      title="Servers"
      entity="server"
      path="servers"
      canWrite={canWrite}
      filter={{ name: 'status', label: 'Status', options: STATUSES }}
      columns={[
        {
          header: 'Name',
          cell: (server) => (
            <Link href={`/servers/${server.id}`} className="font-bold underline underline-offset-4">
              {server.name}
            </Link>
          ),
        },
        { header: 'Status', cell: (server) => <Status value={server.status} /> },
        { header: 'Provider', cell: (server) => `${label(server.provider)}, ${server.region}` },
        { header: 'IP address', cell: (server) => server.ipAddress },
        {
          header: 'Resources',
          cell: (server) => `${server.cpuCores} vCPU, ${server.ramGb} GB RAM, ${server.storageGb} GB`,
        },
      ]}
      fields={[
        { name: 'environmentId', label: 'Environment', from: 'environments', required: true },
        { name: 'name', label: 'Name', required: true, placeholder: 'web-01' },
        { name: 'provider', label: 'Provider', options: ['AWS', 'AZURE', 'GCP', 'OVH', 'ON_PREMISE'] },
        { name: 'region', label: 'Region', required: true, placeholder: 'us-east-1' },
        { name: 'ipAddress', label: 'IP address', required: true, placeholder: '10.0.11.10' },
        { name: 'cpuCores', label: 'vCPU', type: 'number', required: true },
        { name: 'ramGb', label: 'RAM (GB)', type: 'number', required: true },
        { name: 'storageGb', label: 'Storage (GB)', type: 'number', required: true },
        { name: 'status', label: 'Status', options: STATUSES, only: 'edit' },
      ]}
    />
  );
}
