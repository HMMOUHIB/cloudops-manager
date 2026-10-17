'use client';

import { CrudPage } from '@/components/crud-page';
import { Badge } from '@/components/ui/badge';
import { canWrite, useMe } from '@/lib/auth';
import { APP_STATUS } from '@/lib/options';
import type { Application, Server } from '@/lib/types';

export default function ApplicationsPage() {
  const { user } = useMe();
  const write = canWrite(user?.role);
  return (
    <CrudPage<Application>
      title="Applications"
      description="Software running on your servers: version, environment and status."
      path="/applications"
      entity="application"
      defaultSort={{ sortBy: 'name', order: 'asc' }}
      searchPlaceholder="Search by name or version"
      canCreate={write}
      canEdit={write}
      canDelete={write}
      refreshInterval={30_000}
      rowHref={(a) => `/applications/${a.id}`}
      emptyHint="Register the applications deployed on your servers."
      columns={[
        { header: 'Name', sortKey: 'name', cell: (a) => a.name },
        { header: 'Version', sortKey: 'version', cell: (a) => a.version },
        { header: 'Status', sortKey: 'status', cell: (a) => <Badge value={a.status} /> },
        { header: 'Server', cell: (a) => a.server.name },
        { header: 'Environment', cell: (a) => `${a.server.environment.project.name} / ${a.server.environment.name}` },
        { header: 'Port', cell: (a) => a.port ?? <span className="text-muted">-</span> },
      ]}
      fields={[
        { name: 'serverId', label: 'Server', type: 'select', required: true, mode: 'create', optionsFrom: { path: '/servers', label: (s: Server) => `${s.environment.project.name} / ${s.environment.name} / ${s.name}` } },
        { name: 'name', label: 'Name', type: 'text', required: true },
        { name: 'version', label: 'Version', type: 'text', required: true, placeholder: '1.4.2' },
        { name: 'status', label: 'Status', type: 'select', required: true, options: APP_STATUS, defaultValue: 'RUNNING' },
        { name: 'port', label: 'Port', type: 'number', min: 1, max: 65535 },
      ]}
      filters={[
        { name: 'projectId', label: 'Project', optionsFrom: { path: '/projects' } },
        { name: 'status', label: 'Status', options: APP_STATUS },
      ]}
    />
  );
}
