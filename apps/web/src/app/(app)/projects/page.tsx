'use client';

import { CrudPage } from '@/components/crud-page';
import { Badge } from '@/components/ui/badge';
import { isAdmin, useMe } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { PROJECT_STATUS } from '@/lib/options';
import type { Project } from '@/lib/types';

export default function ProjectsPage() {
  const { user } = useMe();
  const admin = isAdmin(user?.role);
  return (
    <CrudPage<Project>
      title="Projects"
      description="Each project groups environments and servers. Access follows the owning team and direct assignments."
      path="/projects"
      entity="project"
      defaultSort={{ sortBy: 'createdAt', order: 'desc' }}
      searchPlaceholder="Search by name or description"
      canCreate={admin}
      canEdit={admin}
      canDelete={admin}
      rowHref={(p) => `/projects/${p.id}`}
      emptyHint={admin ? 'Create the first project, then add environments and servers to it.' : 'You are not assigned to any project yet. Ask an administrator.'}
      columns={[
        { header: 'Name', sortKey: 'name', cell: (p) => p.name },
        { header: 'Status', sortKey: 'status', cell: (p) => <Badge value={p.status} /> },
        { header: 'Team', cell: (p) => p.team?.name ?? <span className="text-muted">No team</span> },
        { header: 'Environments', cell: (p) => p._count.environments },
        { header: 'Created', sortKey: 'createdAt', cell: (p) => formatDateTime(p.createdAt) },
      ]}
      fields={[
        { name: 'name', label: 'Name', type: 'text', required: true },
        { name: 'description', label: 'Description', type: 'textarea', nullable: true },
        { name: 'status', label: 'Status', type: 'select', required: true, options: PROJECT_STATUS, defaultValue: 'ACTIVE' },
        { name: 'teamId', label: 'Owning team', type: 'select', optionsFrom: { path: '/teams' }, emptyOption: 'No team', nullable: true, hint: 'All members of the team can see the project.' },
      ]}
      filters={[
        { name: 'status', label: 'Status', options: PROJECT_STATUS },
        { name: 'teamId', label: 'Team', optionsFrom: { path: '/teams' } },
      ]}
    />
  );
}
