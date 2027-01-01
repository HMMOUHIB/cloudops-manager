'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import useSWR from 'swr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { Select } from '@/components/ui/form';
import { DescriptionList, PageHeader, Section } from '@/components/ui/page';
import { useToast } from '@/components/ui/toast';
import { del, fetcher, post } from '@/lib/api';
import { isAdmin, useMe } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import type { Project } from '@/lib/types';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useMe();
  const admin = isAdmin(user?.role);
  const toast = useToast();
  const project = useSWR<Project>(`/projects/${id}`, fetcher);
  const directory = useSWR<{ id: string; name: string; role: string }[]>(admin ? '/users/directory' : null, fetcher);
  const [pick, setPick] = useState('');

  if (project.error) return <ErrorState error={project.error} retry={() => project.mutate()} />;
  if (!project.data) return <Skeleton className="h-64" />;
  const p = project.data;
  const assigned = new Set(p.assignments?.map((a) => a.userId));

  const assign = async () => {
    try {
      await post(`/projects/${id}/assignments`, { userId: pick });
      toast.success('User assigned');
      setPick('');
      await project.mutate();
    } catch (e) {
      toast.error(e);
    }
  };
  const unassign = async (userId: string) => {
    try {
      await del(`/projects/${id}/assignments/${userId}`);
      toast.success('Assignment removed');
      await project.mutate();
    } catch (e) {
      toast.error(e);
    }
  };

  return (
    <>
      <PageHeader
        title={p.name}
        description={p.description ?? 'No description.'}
        actions={
          <>
            <Badge value={p.status} />
            <Link href={`/servers?projectId=${id}`} className="text-[13px] text-accent hover:underline">
              View servers
            </Link>
          </>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Overview">
          <DescriptionList
            items={[
              ['Owning team', p.team ? <Link key="t" href={`/teams/${p.team.id}`} className="text-accent hover:underline">{p.team.name}</Link> : 'No team'],
              ['Environments', p._count.environments],
              ['Direct assignments', p._count.assignments],
              ['Created', formatDateTime(p.createdAt)],
            ]}
          />
        </Section>

        <Section title="Environments" actions={<Link href="/environments" className="text-[13px] text-accent hover:underline">Manage</Link>}>
          {p.environments && p.environments.length > 0 ? (
            <ul className="divide-y divide-line/60">
              {p.environments.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <Link href={`/servers?environmentId=${e.id}`} className="font-medium hover:text-accent hover:underline">
                    {e.name}
                  </Link>
                  <span className="flex items-center gap-3">
                    <span className="text-muted">{e._count.servers} server{e._count.servers === 1 ? '' : 's'}</span>
                    <Badge value={e.type} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No environment yet" hint="Add a development, staging or production environment to place servers in." />
          )}
        </Section>

        <Section title="Directly assigned users" className="lg:col-span-2">
          {p.assignments && p.assignments.length > 0 ? (
            <ul className="divide-y divide-line/60">
              {p.assignments.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span>
                    <span className="font-medium">{a.user.name}</span> <span className="text-muted">{a.user.email}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <Badge value={a.user.role} />
                    {admin && (
                      <Button size="sm" variant="ghost" className="hover:text-crit" onClick={() => unassign(a.userId)}>
                        Remove
                      </Button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No direct assignment" hint="Team members already have access. Assign a user directly to give access without adding them to the team." />
          )}
          {admin && (
            <div className="flex flex-wrap items-center gap-2 border-t border-line p-4">
              <label className="sr-only" htmlFor="assign-user">
                User to assign
              </label>
              <Select id="assign-user" value={pick} onChange={(e) => setPick(e.target.value)} className="max-w-72">
                <option value="">Choose a user...</option>
                {directory.data?.filter((u) => !assigned.has(u.id)).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
              <Button variant="primary" disabled={!pick} onClick={assign}>
                Assign to project
              </Button>
            </div>
          )}
        </Section>
      </div>
    </>
  );
}
