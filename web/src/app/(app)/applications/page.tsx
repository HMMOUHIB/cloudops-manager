'use client';

import { CrudPage } from '@/components/crud-page';
import { Status } from '@/components/ui';
import type { Application } from '@/lib/types';
import { useRole } from '@/lib/use-role';

const STATUSES = ['RUNNING', 'DEGRADED', 'STOPPED'];

export default function ApplicationsPage() {
  const { canWrite } = useRole();
  return (
    <CrudPage<Application>
      title="Applications"
      entity="application"
      path="applications"
      canWrite={canWrite}
      filter={{ name: 'status', label: 'Status', options: STATUSES }}
      columns={[
        { header: 'Name', cell: (application) => <strong>{application.name}</strong> },
        { header: 'Version', cell: (application) => application.version },
        { header: 'Status', cell: (application) => <Status value={application.status} /> },
        { header: 'Server', cell: (application) => application.server.name },
      ]}
      fields={[
        { name: 'serverId', label: 'Server', from: 'servers', required: true },
        { name: 'name', label: 'Name', required: true },
        { name: 'version', label: 'Version', required: true, placeholder: '1.0.0' },
        { name: 'status', label: 'Status', options: STATUSES },
      ]}
    />
  );
}
