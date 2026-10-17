'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import useSWR from 'swr';
import { Badge } from '@/components/ui/badge';
import { ErrorState, Skeleton } from '@/components/ui/feedback';
import { Select } from '@/components/ui/form';
import { DescriptionList, PageHeader, Section } from '@/components/ui/page';
import { useToast } from '@/components/ui/toast';
import { fetcher, patch } from '@/lib/api';
import { canWrite, useMe } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { APP_STATUS } from '@/lib/options';
import type { Application } from '@/lib/types';

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useMe();
  const toast = useToast();
  const app = useSWR<Application>(`/applications/${id}`, fetcher);

  if (app.error) return <ErrorState error={app.error} retry={() => app.mutate()} />;
  if (!app.data) return <Skeleton className="h-48" />;
  const a = app.data;

  return (
    <>
      <PageHeader title={a.name} description={`Version ${a.version} on ${a.server.name}`} actions={<Badge value={a.status} />} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Details">
          <DescriptionList
            items={[
              ['Server', <Link key="s" href={`/servers/${a.server.id}`} className="text-accent hover:underline">{a.server.name}</Link>],
              ['Project', a.server.environment.project.name],
              ['Environment', a.server.environment.name],
              ['Port', a.port ?? '-'],
              ['Registered', formatDateTime(a.createdAt)],
              ['Last change', formatDateTime(a.updatedAt)],
            ]}
          />
        </Section>
        {canWrite(user?.role) && (
          <Section title="Change status">
            <div className="p-4">
              <label htmlFor="app-status" className="text-[13px] font-medium">
                Status
              </label>
              <Select
                id="app-status"
                className="mt-1.5"
                value={a.status}
                onChange={async (e) => {
                  try {
                    await patch(`/applications/${id}`, { status: e.target.value });
                    toast.success('Application status updated');
                    await app.mutate();
                  } catch (err) {
                    toast.error(err);
                  }
                }}
              >
                {APP_STATUS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
          </Section>
        )}
      </div>
    </>
  );
}
