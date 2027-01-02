'use client';

import { CrudPage } from '@/components/crud-page';
import { Status } from '@/components/ui';
import type { Project } from '@/lib/types';
import { useRole } from '@/lib/use-role';

export default function ProjectsPage() {
  const { isAdmin } = useRole();
  return (
    <CrudPage<Project>
      title="Projects"
      entity="project"
      path="projects"
      canWrite={isAdmin}
      columns={[
        { header: 'Name', cell: (project) => <strong>{project.name}</strong> },
        { header: 'Description', cell: (project) => project.description || 'None' },
        { header: 'Status', cell: (project) => <Status value={project.status} /> },
      ]}
      fields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'description', label: 'Description' },
        { name: 'status', label: 'Status', options: ['ACTIVE', 'ARCHIVED'] },
      ]}
    />
  );
}
