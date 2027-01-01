'use client';

import { CrudPage } from '@/components/crud-page';
import { Badge } from '@/components/ui/badge';
import { AccessDenied, Skeleton } from '@/components/ui/feedback';
import { isAdmin, useMe } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';
import { ROLE } from '@/lib/options';
import type { User } from '@/lib/types';

export default function UsersPage() {
  const { user, isLoading } = useMe();
  if (isLoading) return <Skeleton className="h-40" />;
  if (!isAdmin(user?.role)) return <AccessDenied />;
  return (
    <CrudPage<User>
      title="Users and roles"
      description="Create accounts and decide who can administer, operate or only view. Role changes apply immediately."
      path="/users"
      entity="user"
      defaultSort={{ sortBy: 'createdAt', order: 'desc' }}
      searchPlaceholder="Search by name or email"
      canCreate
      canEdit
      canDelete
      columns={[
        { header: 'Name', sortKey: 'name', cell: (u) => u.name },
        { header: 'Email', sortKey: 'email', cell: (u) => u.email },
        { header: 'Role', sortKey: 'role', cell: (u) => <Badge value={u.role} /> },
        { header: 'Status', cell: (u) => <Badge value={u.isActive ? 'ACTIVE' : 'STOPPED'} label={u.isActive ? 'Active' : 'Deactivated'} /> },
        { header: 'Created', sortKey: 'createdAt', cell: (u) => formatDateTime(u.createdAt) },
      ]}
      fields={[
        { name: 'name', label: 'Full name', type: 'text', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true, mode: 'create' },
        { name: 'password', label: 'Password', type: 'password', required: true, mode: 'create', hint: '8 characters or more, with a letter and a digit.' },
        { name: 'password', label: 'New password', type: 'password', mode: 'edit', hint: 'Leave empty to keep the current one. Setting one signs the user out everywhere.' },
        { name: 'role', label: 'Role', type: 'select', required: true, options: ROLE, defaultValue: 'VIEWER', hint: 'You cannot change your own role.' },
        { name: 'isActive', label: 'Account is active', type: 'checkbox', mode: 'edit', defaultValue: true },
      ]}
      filters={[
        { name: 'role', label: 'Role', options: ROLE },
        { name: 'isActive', label: 'Status', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Deactivated' }] },
      ]}
    />
  );
}
