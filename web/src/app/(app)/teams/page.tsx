'use client';

import { X } from 'lucide-react';
import { useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { CrudPage } from '@/components/crud-page';
import { ErrorMessage } from '@/components/ui';
import { fetcher, send } from '@/lib/api';
import type { Page, Project, Team, User } from '@/lib/types';
import { useRole } from '@/lib/use-role';

interface Choice {
  id: string;
  name: string;
}

interface LinksProps {
  // for example "teams/<id>/members"
  path: string;
  current: Choice[];
  choices: Choice[];
  label: string;
  canWrite: boolean;
}

// The people or projects linked to a team, with a list to add one.
function Links({ path, current, choices, label, canWrite }: LinksProps) {
  const { mutate } = useSWRConfig();
  const [error, setError] = useState<Error>();
  const free = choices.filter((choice) => !current.some((item) => item.id === choice.id));

  async function change(method: 'PUT' | 'DELETE', id: string) {
    setError(undefined);
    try {
      await send(method, `${path}/${id}`);
      await mutate((key) => typeof key === 'string' && key.startsWith('teams'));
    } catch (cause) {
      setError(cause as Error);
    }
  }

  return (
    <div className="flex min-w-48 flex-wrap items-center gap-2">
      {current.map((item) => (
        <span key={item.id} className="inline-flex min-h-9 items-center bg-raised pl-3">
          {item.name}
          {canWrite ? (
            <button
              onClick={() => change('DELETE', item.id)}
              aria-label={`Remove ${item.name}`}
              className="size-9 cursor-pointer text-muted hover:text-crit"
            >
              <X size={16} className="mx-auto" aria-hidden />
            </button>
          ) : (
            <span className="w-3" />
          )}
        </span>
      ))}
      {canWrite && free.length > 0 && (
        <select
          aria-label={label}
          value=""
          onChange={(event) => change('PUT', event.target.value)}
          className="field max-w-36"
        >
          <option value="">Add…</option>
          {free.map((choice) => (
            <option key={choice.id} value={choice.id}>
              {choice.name}
            </option>
          ))}
        </select>
      )}
      {error && <ErrorMessage error={error} />}
    </div>
  );
}

const asChoice = (user: User): Choice => ({ id: user.id, name: user.email });

export default function TeamsPage() {
  const { isAdmin } = useRole();
  const { data: users } = useSWR<User[]>(isAdmin ? 'users' : null, fetcher);
  const { data: projects } = useSWR<Page<Project>>('projects?limit=100', fetcher);

  return (
    <CrudPage<Team>
      title="Teams"
      entity="team"
      path="teams"
      canWrite={isAdmin}
      columns={[
        { header: 'Name', cell: (team) => <strong>{team.name}</strong> },
        {
          header: 'Members',
          cell: (team) => (
            <Links
              path={`teams/${team.id}/members`}
              current={team.members.map(asChoice)}
              choices={(users ?? []).map(asChoice)}
              label={`Add a member to ${team.name}`}
              canWrite={isAdmin}
            />
          ),
        },
        {
          header: 'Projects',
          cell: (team) => (
            <Links
              path={`teams/${team.id}/projects`}
              current={team.projects}
              choices={projects?.items ?? []}
              label={`Assign a project to ${team.name}`}
              canWrite={isAdmin}
            />
          ),
        },
      ]}
      fields={[{ name: 'name', label: 'Name', required: true }]}
    />
  );
}
