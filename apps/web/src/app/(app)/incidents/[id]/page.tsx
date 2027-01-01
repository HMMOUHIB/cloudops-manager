'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import useSWR from 'swr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ErrorState, Skeleton } from '@/components/ui/feedback';
import { Select, Textarea } from '@/components/ui/form';
import { DescriptionList, PageHeader, Section } from '@/components/ui/page';
import { useToast } from '@/components/ui/toast';
import { fetcher, patch, post } from '@/lib/api';
import { canWrite, useMe } from '@/lib/auth';
import { formatDateTime, humanize } from '@/lib/format';
import { INCIDENT_NEXT } from '@/lib/options';
import type { Incident } from '@/lib/types';

const ACTION_LABEL: Record<string, string> = {
  INVESTIGATING: 'Start investigating',
  RESOLVED: 'Mark as resolved',
  CLOSED: 'Close incident',
  OPEN: 'Reopen',
};

export default function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useMe();
  const write = canWrite(user?.role);
  const toast = useToast();
  const incident = useSWR<Incident>(`/incidents/${id}`, fetcher, { refreshInterval: 20_000 });
  const directory = useSWR<{ id: string; name: string }[]>(write ? '/users/directory' : null, fetcher);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  if (incident.error) return <ErrorState error={incident.error} retry={() => incident.mutate()} />;
  if (!incident.data) return <Skeleton className="h-64" />;
  const i = incident.data;

  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(done);
      await incident.mutate();
    } catch (e) {
      toast.error(e);
      await incident.mutate();
    } finally {
      setBusy(false);
    }
  };

  const addComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    await run(async () => {
      await post(`/incidents/${id}/comments`, { message: comment.trim() });
      setComment('');
    }, 'Comment added');
  };

  return (
    <>
      <PageHeader
        title={i.title}
        description={i.description ?? undefined}
        actions={
          <>
            <Badge value={i.severity} />
            <Badge value={i.status} />
          </>
        }
      />

      {write && INCIDENT_NEXT[i.status].length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {INCIDENT_NEXT[i.status].map((next) => (
            <Button
              key={next}
              variant={next === 'RESOLVED' || next === 'CLOSED' ? 'primary' : 'secondary'}
              loading={busy}
              onClick={() => run(() => post(`/incidents/${id}/status`, { status: next }), `Incident is now ${humanize(next).toLowerCase()}`)}
            >
              {ACTION_LABEL[next]}
            </Button>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <Section title="Timeline">
            <ol className="divide-y divide-line/60">
              {i.events?.map((ev) => (
                <li key={ev.id} className="px-4 py-3">
                  <p className="text-[12px] text-muted">
                    {humanize(ev.type)} · {ev.author?.name ?? 'System'} · {formatDateTime(ev.createdAt)}
                  </p>
                  <p className="mt-0.5">{ev.message}</p>
                </li>
              ))}
            </ol>
            {write && (
              <form onSubmit={addComment} className="flex flex-col gap-2 border-t border-line p-4">
                <label htmlFor="comment" className="text-[13px] font-medium">
                  Add a comment
                </label>
                <Textarea id="comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder="What did you find or do?" />
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" disabled={!comment.trim()} loading={busy}>
                    Post comment
                  </Button>
                </div>
              </form>
            )}
          </Section>

          <Section title={`Linked alerts (${i.alerts?.length ?? 0})`}>
            {i.alerts && i.alerts.length > 0 ? (
              <ul className="divide-y divide-line/60">
                {i.alerts.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span>{a.message}</span>
                    <Badge value={a.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-6 text-center text-muted">No alert is linked to this incident.</p>
            )}
          </Section>
        </div>

        <Section title="Details" className="self-start">
          <DescriptionList
            items={[
              ['Project', i.project.name],
              ['Server', i.server ? <Link key="s" href={`/servers/${i.server.id}`} className="text-accent hover:underline">{i.server.name}</Link> : 'None'],
              ['Reported by', i.reporter?.name ?? 'System (automatic)'],
              ['Started', formatDateTime(i.startedAt)],
              ['Resolved', formatDateTime(i.resolvedAt)],
            ]}
          />
          {write && (
            <div className="border-t border-line p-4">
              <label htmlFor="assignee" className="text-[13px] font-medium">
                Assignee
              </label>
              <Select
                id="assignee"
                className="mt-1.5"
                value={i.assignee?.id ?? ''}
                disabled={busy}
                onChange={(e) => run(() => patch(`/incidents/${id}`, { assigneeId: e.target.value || null }), 'Assignee updated')}
              >
                <option value="">Unassigned</option>
                {directory.data?.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </Section>
      </div>
    </>
  );
}
