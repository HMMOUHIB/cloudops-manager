'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import useSWR from 'swr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Select } from '@/components/ui/form';
import { PageHeader, Section } from '@/components/ui/page';
import { useToast } from '@/components/ui/toast';
import { del, fetcher, patch, post } from '@/lib/api';
import { isAdmin, useMe } from '@/lib/auth';
import type { Page, Team, User } from '@/lib/types';

export default function TeamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useMe();
  const admin = isAdmin(user?.role);
  const toast = useToast();
  const team = useSWR<Team>(`/teams/${id}`, fetcher);
  const users = useSWR<Page<User>>(admin ? '/users?limit=100&sortBy=name&order=asc&isActive=true' : null, fetcher);
  const [pick, setPick] = useState('');

  if (team.error) return <ErrorState error={team.error} retry={() => team.mutate()} />;
  if (!team.data) return <Skeleton className="h-64" />;
  const t = team.data;
  const memberIds = new Set(t.memberships?.map((m) => m.userId));

  const run = async (fn: () => Promise<unknown>, done: string) => {
    try {
      await fn();
      toast.success(done);
      await team.mutate();
    } catch (e) {
      toast.error(e);
    }
  };

  return (
    <>
      <PageHeader title={t.name} description={t.description ?? 'No description.'} />
      <Section title={`Members (${t.memberships?.length ?? 0})`}>
        {t.memberships && t.memberships.length > 0 ? (
          <ul className="divide-y divide-line/60">
            {t.memberships.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
                <span>
                  <span className="font-medium">{m.user.name}</span> <span className="text-muted">{m.user.email}</span>
                </span>
                <span className="flex items-center gap-3">
                  <Badge value={m.user.role} />
                  {admin ? (
                    <>
                      <label className="sr-only" htmlFor={`role-${m.id}`}>
                        Team role of {m.user.name}
                      </label>
                      <Select
                        id={`role-${m.id}`}
                        value={m.role}
                        className="w-28"
                        onChange={(e) => run(() => patch(`/teams/${id}/members/${m.userId}`, { role: e.target.value }), 'Team role updated')}
                      >
                        <option value="LEAD">Lead</option>
                        <option value="MEMBER">Member</option>
                      </Select>
                      <Button size="sm" variant="ghost" className="hover:text-crit" onClick={() => run(() => del(`/teams/${id}/members/${m.userId}`), 'Member removed')}>
                        Remove
                      </Button>
                    </>
                  ) : (
                    <Badge value={m.role} />
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No members yet" hint={admin ? 'Add users below so they can see the projects of this team.' : undefined} />
        )}
        {admin && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line p-4">
            <label className="sr-only" htmlFor="add-member">
              User to add
            </label>
            <Select id="add-member" value={pick} onChange={(e) => setPick(e.target.value)} className="max-w-72">
              <option value="">Choose a user...</option>
              {users.data?.items.filter((u) => !memberIds.has(u.id)).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
            <Button
              variant="primary"
              disabled={!pick}
              onClick={() =>
                run(async () => {
                  await post(`/teams/${id}/members`, { userId: pick });
                  setPick('');
                }, 'Member added')
              }
            >
              Add to team
            </Button>
          </div>
        )}
      </Section>
    </>
  );
}
