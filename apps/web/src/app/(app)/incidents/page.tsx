'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CrudPage } from '@/components/crud-page';
import { Badge } from '@/components/ui/badge';
import { canWrite, useMe } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { INCIDENT_STATUS, SEVERITY } from '@/lib/options';
import type { Incident, Server } from '@/lib/types';

function IncidentsList() {
  const { user } = useMe();
  const params = useSearchParams();
  const initialFilters = Object.fromEntries(['status', 'severity', 'serverId'].flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : [])));
  return (
    <CrudPage<Incident>
      title="Incidents"
      description="Disruptions to track from first alert to closure. Critical alerts open an incident automatically."
      path="/incidents"
      entity="incident"
      defaultSort={{ sortBy: 'startedAt', order: 'desc' }}
      searchPlaceholder="Search by title or description"
      canCreate={canWrite(user?.role)}
      canEdit={false}
      canDelete={false}
      refreshInterval={30_000}
      initialFilters={initialFilters}
      rowHref={(i) => `/incidents/${i.id}`}
      emptyHint="Nothing has gone wrong yet. Open an incident manually if you need to track a problem."
      columns={[
        { header: 'Title', sortKey: 'title', cell: (i) => i.title },
        { header: 'Severity', sortKey: 'severity', cell: (i) => <Badge value={i.severity} /> },
        { header: 'Status', sortKey: 'status', cell: (i) => <Badge value={i.status} /> },
        { header: 'Project', cell: (i) => i.project.name },
        { header: 'Server', cell: (i) => i.server?.name ?? <span className="text-muted">-</span> },
        { header: 'Assignee', cell: (i) => i.assignee?.name ?? <span className="text-muted">Unassigned</span> },
        { header: 'Started', sortKey: 'startedAt', cell: (i) => formatDateTime(i.startedAt) },
      ]}
      fields={[
        { name: 'title', label: 'Title', type: 'text', required: true },
        { name: 'description', label: 'What is happening?', type: 'textarea' },
        { name: 'severity', label: 'Severity', type: 'select', required: true, options: SEVERITY, defaultValue: 'WARNING' },
        { name: 'projectId', label: 'Project', type: 'select', required: true, optionsFrom: { path: '/projects' } },
        { name: 'serverId', label: 'Server', type: 'select', optionsFrom: { path: '/servers', label: (s: Server) => `${s.environment.project.name} / ${s.name}` }, emptyOption: 'No specific server', hint: 'Must belong to the chosen project.' },
        { name: 'assigneeId', label: 'Assignee', type: 'select', optionsFrom: { path: '/users/directory' }, emptyOption: 'Unassigned' },
      ]}
      filters={[
        { name: 'status', label: 'Status', options: INCIDENT_STATUS },
        { name: 'severity', label: 'Severity', options: SEVERITY },
        { name: 'projectId', label: 'Project', optionsFrom: { path: '/projects' } },
      ]}
    />
  );
}

export default function IncidentsPage() {
  return (
    <Suspense>
      <IncidentsList />
    </Suspense>
  );
}
