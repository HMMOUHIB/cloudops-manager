'use client';

import { CrudPage } from '@/components/crud-page';
import { isAdmin, useMe } from '@/lib/auth';
import type { Team } from '@/lib/types';

export default function TeamsPage() {
  const { user } = useMe();
  const admin = isAdmin(user?.role);
  return (
    <CrudPage<Team>
      title="Teams"
      description="Teams give their members access to the projects they own."
      path="/teams"
      entity="team"
      defaultSort={{ sortBy: 'name', order: 'asc' }}
      searchPlaceholder="Search by name"
      canCreate={admin}
      canEdit={admin}
      canDelete={admin}
      rowHref={(t) => `/teams/${t.id}`}
      emptyHint={admin ? 'Create a team, then add members and link it to projects.' : 'You are not a member of any team.'}
      columns={[
        { header: 'Name', sortKey: 'name', cell: (t) => t.name },
        { header: 'Description', cell: (t) => t.description ?? <span className="text-muted">-</span> },
        { header: 'Members', cell: (t) => t._count.memberships },
        { header: 'Projects', cell: (t) => t._count.projects },
      ]}
      fields={[
        { name: 'name', label: 'Name', type: 'text', required: true },
        { name: 'description', label: 'Description', type: 'textarea', nullable: true },
      ]}
    />
  );
}
