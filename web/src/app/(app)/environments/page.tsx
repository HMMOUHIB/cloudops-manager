'use client';

import { CrudPage } from '@/components/crud-page';
import { label } from '@/components/ui';
import type { Environment } from '@/lib/types';
import { useRole } from '@/lib/use-role';

export default function EnvironmentsPage() {
  const { canWrite } = useRole();
  return (
    <CrudPage<Environment>
      title="Environments"
      entity="environment"
      path="environments"
      canWrite={canWrite}
      columns={[
        { header: 'Name', cell: (environment) => <strong>{environment.name}</strong> },
        { header: 'Type', cell: (environment) => label(environment.type) },
        { header: 'Project', cell: (environment) => environment.project.name },
      ]}
      fields={[
        { name: 'projectId', label: 'Project', from: 'projects', required: true, only: 'create' },
        { name: 'name', label: 'Name', required: true },
        { name: 'type', label: 'Type', options: ['DEVELOPMENT', 'STAGING', 'PRODUCTION'] },
      ]}
    />
  );
}
