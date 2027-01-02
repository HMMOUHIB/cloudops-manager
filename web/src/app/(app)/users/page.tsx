'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import useSWR from 'swr';
import { Modal } from '@/components/modal';
import { RecordForm } from '@/components/record-form';
import { Load, PageTitle } from '@/components/ui';
import { fetcher, send } from '@/lib/api';
import type { User } from '@/lib/types';

const CAN: Record<string, string> = {
  ADMIN: 'Manages everything',
  DEVOPS: 'Manages environments, servers, applications, alerts and incidents',
  VIEWER: 'Reads only',
};

// The API answers 403 to anyone who is not ADMIN.
export default function UsersPage() {
  const [creating, setCreating] = useState(false);
  const { data, error, isLoading, mutate } = useSWR<User[]>('users', fetcher);

  return (
    <>
      <PageTitle title="Users and roles">
        <button onClick={() => setCreating(true)} className="button button-main cut">
          <Plus size={18} aria-hidden /> New user
        </button>
      </PageTitle>

      <Load error={error} isLoading={isLoading}>
        <ul className="panel divide-y divide-line">
          {data?.map((user) => (
            <li key={user.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4">
              <strong className="mr-auto">{user.email}</strong>
              <span className="text-sm text-muted">{CAN[user.role]}</span>
              <span className="w-20 text-right font-semibold">{user.role}</span>
            </li>
          ))}
        </ul>
      </Load>

      {creating && (
        <Modal title="New user" onClose={() => setCreating(false)}>
          <RecordForm
            fields={[
              { name: 'email', label: 'Email', type: 'email', required: true },
              { name: 'password', label: 'Password (8 characters or more)', type: 'password', required: true },
              { name: 'role', label: 'Role', options: ['VIEWER', 'DEVOPS', 'ADMIN'] },
            ]}
            onSave={async (values) => {
              await send('POST', 'users', values);
              setCreating(false);
              await mutate();
            }}
            onCancel={() => setCreating(false)}
          />
        </Modal>
      )}
    </>
  );
}
