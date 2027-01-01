'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { CrudPage } from '@/components/crud-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { post } from '@/lib/api';
import { canWrite, useMe } from '@/lib/auth';
import { formatDateTime, timeAgo } from '@/lib/format';
import { ALERT_STATUS, SEVERITY } from '@/lib/options';
import type { Alert } from '@/lib/types';

function AlertActions({ alert, refresh }: { alert: Alert; refresh: () => Promise<unknown> }) {
  const toast = useToast();
  const run = async (action: 'acknowledge' | 'resolve') => {
    try {
      await post(`/alerts/${alert.id}/${action}`);
      toast.success(action === 'acknowledge' ? 'Alert acknowledged' : 'Alert resolved');
      await refresh();
    } catch (e) {
      toast.error(e);
      await refresh();
    }
  };
  return (
    <>
      {alert.status === 'OPEN' && (
        <Button size="sm" variant="ghost" onClick={() => run('acknowledge')}>
          Acknowledge
        </Button>
      )}
      {alert.status !== 'RESOLVED' && (
        <Button size="sm" variant="ghost" onClick={() => run('resolve')}>
          Resolve
        </Button>
      )}
    </>
  );
}

function AlertsList() {
  const { user } = useMe();
  const write = canWrite(user?.role);
  const params = useSearchParams();
  const initialFilters = Object.fromEntries(['status', 'severity', 'serverId'].flatMap((k) => (params.get(k) ? [[k, params.get(k)!]] : [])));
  return (
    <CrudPage<Alert>
      title="Alerts"
      description="History of threshold breaches. Open alerts close by themselves when the value recovers."
      path="/alerts"
      entity="alert"
      defaultSort={{ sortBy: 'triggeredAt', order: 'desc' }}
      searchPlaceholder="Search in alert messages"
      canCreate={false}
      canEdit={false}
      canDelete={false}
      refreshInterval={15_000}
      initialFilters={initialFilters}
      emptyHint="No alert has been raised. Alerts appear when a monitoring sample breaks an alert rule."
      rowActions={write ? (alert, refresh) => <AlertActions alert={alert} refresh={refresh} /> : undefined}
      columns={[
        { header: 'Severity', sortKey: 'severity', cell: (a) => <Badge value={a.severity} /> },
        { header: 'Status', sortKey: 'status', cell: (a) => <Badge value={a.status} /> },
        { header: 'Alert', cell: (a) => <span title={a.rule.name}>{a.message}</span> },
        { header: 'Server', cell: (a) => <Link href={`/servers/${a.serverId}`} className="hover:text-accent hover:underline">{a.server.name}</Link> },
        {
          header: 'Triggered',
          sortKey: 'triggeredAt',
          cell: (a) => <span title={formatDateTime(a.triggeredAt)}>{timeAgo(a.triggeredAt)}</span>,
        },
        {
          header: 'Incident',
          cell: (a) => (a.incidentId ? <Link href={`/incidents/${a.incidentId}`} className="text-accent hover:underline">View</Link> : <span className="text-muted">-</span>),
        },
      ]}
      fields={[]}
      filters={[
        { name: 'status', label: 'Status', options: ALERT_STATUS },
        { name: 'severity', label: 'Severity', options: SEVERITY },
        { name: 'projectId', label: 'Project', optionsFrom: { path: '/projects' } },
      ]}
    />
  );
}

export default function AlertsPage() {
  return (
    <Suspense>
      <AlertsList />
    </Suspense>
  );
}
