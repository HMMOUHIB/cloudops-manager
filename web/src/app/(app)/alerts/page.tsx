'use client';

import Link from 'next/link';
import { useState } from 'react';
import useSWR from 'swr';
import { Modal } from '@/components/modal';
import { RecordForm } from '@/components/record-form';
import { ErrorMessage, Load, PageTitle, Status, time } from '@/components/ui';
import { fetcher, send } from '@/lib/api';
import type { Alert, AlertRule, Page } from '@/lib/types';
import { useRole } from '@/lib/use-role';

export default function AlertsPage() {
  const { canWrite } = useRole();
  const [state, setState] = useState('open');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<Error>();
  const alerts = useSWR<Page<Alert>>(`alerts?limit=50${state && `&state=${state}`}`, fetcher, {
    refreshInterval: 15_000,
    keepPreviousData: true,
  });
  const rules = useSWR<AlertRule[]>('alert-rules', fetcher);

  async function change(method: string, path: string, body?: unknown) {
    setError(undefined);
    try {
      await send(method, path, body);
      await rules.mutate();
    } catch (cause) {
      setError(cause as Error);
    }
  }

  return (
    <>
      <PageTitle title="Alerts">
        <select
          aria-label="State"
          value={state}
          onChange={(event) => setState(event.target.value)}
          className="field max-w-40"
        >
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
          <option value="">All</option>
        </select>
      </PageTitle>

      <Load
        error={alerts.error}
        isLoading={alerts.isLoading}
        isEmpty={alerts.data?.total === 0}
        empty={state === 'open' ? 'No open alert: every server is within its limits.' : 'No alert here.'}
      >
        <ul className="panel divide-y divide-line">
          {alerts.data?.items.map((alert) => (
            <li key={alert.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
              <span>
                <Link href={`/servers/${alert.server.id}`} className="font-semibold hover:underline">
                  {alert.server.name}
                </Link>{' '}
                {alert.message}
              </span>
              <span className="flex flex-wrap gap-4 text-sm text-muted">
                {time(alert.createdAt)}
                <Status value={alert.resolvedAt ? 'RESOLVED' : alert.rule.severity} />
              </span>
            </li>
          ))}
        </ul>
      </Load>

      <div className="mt-12 mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="subtitle">Alert rules</h2>
        {canWrite && (
          <button onClick={() => setCreating(true)} className="button button-main cut">
            New rule
          </button>
        )}
      </div>
      {error && <ErrorMessage error={error} />}
      <Load
        error={rules.error}
        isLoading={rules.isLoading}
        isEmpty={rules.data?.length === 0}
        empty="No rule yet, so no alert can open."
      >
        <ul className="panel divide-y divide-line">
          {rules.data?.map((rule) => (
            <li key={rule.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <span>
                <strong>{rule.name}</strong>{' '}
                <span className="text-muted">
                  {rule.metric === 'AVAILABILITY'
                    ? 'when the server does not answer'
                    : `when ${rule.metric === 'CPU' ? 'CPU' : 'memory'} is above ${rule.threshold}%`}
                </span>
              </span>
              <span className="flex items-center gap-3">
                {rule.enabled ? <Status value={rule.severity} /> : <span className="text-muted">Disabled</span>}
                {canWrite && (
                  <>
                    <button
                      onClick={() => change('PATCH', `alert-rules/${rule.id}`, { enabled: !rule.enabled })}
                      className="button"
                    >
                      {rule.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button onClick={() => change('DELETE', `alert-rules/${rule.id}`)} className="button">
                      Delete
                    </button>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Load>

      {creating && (
        <Modal title="New alert rule" onClose={() => setCreating(false)}>
          <RecordForm
            fields={[
              { name: 'name', label: 'Name', required: true, placeholder: 'Memory critical' },
              { name: 'metric', label: 'Measure', options: ['CPU', 'MEMORY', 'AVAILABILITY'] },
              { name: 'threshold', label: 'Limit in % (not used for availability)', type: 'number' },
              { name: 'severity', label: 'Severity', options: ['WARNING', 'CRITICAL'] },
            ]}
            onSave={async (values) => {
              await send('POST', 'alert-rules', values);
              setCreating(false);
              await rules.mutate();
            }}
            onCancel={() => setCreating(false)}
          />
        </Modal>
      )}
    </>
  );
}
