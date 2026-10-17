'use client';

import { CrudPage } from '@/components/crud-page';
import { Badge } from '@/components/ui/badge';
import { canWrite, useMe } from '@/lib/auth';
import { ENV_TYPE } from '@/lib/options';
import type { Environment } from '@/lib/types';

export default function EnvironmentsPage() {
  const { user } = useMe();
  const write = canWrite(user?.role);
  return (
    <CrudPage<Environment>
      title="Environments"
      description="Development, staging and production spaces of each project. Servers live inside an environment."
      path="/environments"
      entity="environment"
      defaultSort={{ sortBy: 'name', order: 'asc' }}
      searchPlaceholder="Search by name"
      canCreate={write}
      canEdit={write}
      canDelete={write}
      emptyHint="Environments appear here once a project has at least one."
      columns={[
        { header: 'Name', sortKey: 'name', cell: (e) => e.name },
        { header: 'Type', sortKey: 'type', cell: (e) => <Badge value={e.type} /> },
        { header: 'Project', cell: (e) => e.project.name },
        { header: 'Servers', cell: (e) => e._count.servers },
      ]}
      fields={[
        { name: 'projectId', label: 'Project', type: 'select', required: true, mode: 'create', optionsFrom: { path: '/projects' } },
        { name: 'name', label: 'Name', type: 'text', required: true },
        { name: 'type', label: 'Type', type: 'select', required: true, options: ENV_TYPE },
        { name: 'description', label: 'Description', type: 'textarea', nullable: true },
      ]}
      filters={[
        { name: 'projectId', label: 'Project', optionsFrom: { path: '/projects' } },
        { name: 'type', label: 'Type', options: ENV_TYPE },
      ]}
    />
  );
}
