'use client';

import { CrudPage } from '@/components/crud-page';
import { Badge } from '@/components/ui/badge';
import { canWrite, useMe } from '@/lib/auth';
import { humanize } from '@/lib/format';
import { METRIC, SEVERITY } from '@/lib/options';
import type { AlertRule, Server } from '@/lib/types';

export default function AlertRulesPage() {
  const { user } = useMe();
  const write = canWrite(user?.role);
  return (
    <CrudPage<AlertRule>
      title="Alert rules"
      description="Thresholds checked on every monitoring sample. A breach opens one alert; it closes by itself when the value recovers."
      path="/alert-rules"
      entity="alert rule"
      defaultSort={{ sortBy: 'createdAt', order: 'desc' }}
      searchPlaceholder="Search by name"
      canCreate={write}
      canEdit={write}
      canDelete={write}
      emptyHint="Without rules no alert is ever raised. Add one for CPU, memory, storage or availability."
      columns={[
        { header: 'Name', sortKey: 'name', cell: (r) => r.name },
        { header: 'Condition', cell: (r) => (r.metric === 'AVAILABILITY' ? `Availability ${r.comparison === 'GT' ? '>' : '<'} ${r.threshold}` : `${humanize(r.metric)} ${r.comparison === 'GT' ? '>' : '<'} ${r.threshold}%`) },
        { header: 'Severity', sortKey: 'severity', cell: (r) => <Badge value={r.severity} /> },
        { header: 'Applies to', cell: (r) => (r.server ? r.server.name : `All servers of ${r.project.name}`) },
        { header: 'State', cell: (r) => <Badge value={r.enabled ? 'ACTIVE' : 'STOPPED'} label={r.enabled ? 'Enabled' : 'Disabled'} /> },
      ]}
      fields={[
        { name: 'name', label: 'Name', type: 'text', required: true, placeholder: 'High CPU' },
        { name: 'projectId', label: 'Project', type: 'select', required: true, mode: 'create', optionsFrom: { path: '/projects' } },
        { name: 'serverId', label: 'Server', type: 'select', optionsFrom: { path: '/servers', label: (s: Server) => `${s.environment.project.name} / ${s.name}` }, emptyOption: 'Every server of the project', nullable: true, hint: 'Must belong to the chosen project.' },
        { name: 'metric', label: 'Metric', type: 'select', required: true, options: METRIC },
        { name: 'comparison', label: 'Alert when the value is', type: 'select', required: true, options: [{ value: 'GT', label: 'above the threshold' }, { value: 'LT', label: 'below the threshold' }], defaultValue: 'GT' },
        { name: 'threshold', label: 'Threshold (0-100)', type: 'number', required: true, min: 0, max: 100, defaultValue: '85' },
        { name: 'severity', label: 'Severity', type: 'select', required: true, options: SEVERITY, defaultValue: 'WARNING', hint: 'A critical alert also opens an incident.' },
        { name: 'enabled', label: 'Enabled', type: 'checkbox', defaultValue: true },
      ]}
      filters={[
        { name: 'projectId', label: 'Project', optionsFrom: { path: '/projects' } },
        { name: 'severity', label: 'Severity', options: SEVERITY },
        { name: 'metric', label: 'Metric', options: METRIC },
      ]}
    />
  );
}
