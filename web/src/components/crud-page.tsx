'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import useSWR from 'swr';
import { fetcher, send } from '@/lib/api';
import type { Page } from '@/lib/types';
import { Modal } from './modal';
import { type Field, RecordForm } from './record-form';
import { ErrorMessage, label, Load, PageTitle } from './ui';

export interface Column<T> {
  header: string;
  cell: (item: T) => ReactNode;
}

interface CrudPageProps<T> {
  title: string;
  entity: string;
  path: string;
  columns: Column<T>[];
  fields: Field[];
  canWrite: boolean;
  filter?: { name: string; label: string; options: string[] };
}

const LIMIT = 10;

// One component for every list: search, filter, pages, create, edit and delete.
export function CrudPage<T extends { id: string; name: string }>({
  title,
  entity,
  path,
  columns,
  fields,
  canWrite,
  filter,
}: CrudPageProps<T>) {
  const [search, setSearch] = useState('');
  const [filterValue, setFilterValue] = useState('');
  const [page, setPage] = useState(1);
  const [edited, setEdited] = useState<T | 'new'>();
  const [deleted, setDeleted] = useState<T>();
  const [deleteError, setDeleteError] = useState<Error>();

  const query = new URLSearchParams({ page: String(page), limit: String(LIMIT) });
  if (search) query.set('search', search);
  if (filter && filterValue) query.set(filter.name, filterValue);

  const { data, error, isLoading, mutate } = useSWR<Page<T>>(`${path}?${query}`, fetcher, {
    keepPreviousData: true,
    refreshInterval: 30_000,
  });
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / LIMIT));

  async function save(values: Record<string, unknown>) {
    if (edited === 'new') await send('POST', path, values);
    else await send('PATCH', `${path}/${edited?.id}`, values);
    setEdited(undefined);
    await mutate();
  }

  async function remove() {
    try {
      await send('DELETE', `${path}/${deleted?.id}`);
      setDeleted(undefined);
      await mutate();
    } catch (cause) {
      setDeleteError(cause as Error);
    }
  }

  return (
    <>
      <PageTitle title={title}>
        {canWrite && (
          <button onClick={() => setEdited('new')} className="button button-main cut">
            <Plus size={18} aria-hidden /> New {entity}
          </button>
        )}
      </PageTitle>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label={`Search ${title.toLowerCase()}`}
          placeholder="Search by name"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className="field sm:max-w-xs"
        />
        {filter && (
          <select
            aria-label={filter.label}
            value={filterValue}
            onChange={(event) => {
              setFilterValue(event.target.value);
              setPage(1);
            }}
            className="field sm:max-w-48"
          >
            <option value="">{filter.label}: all</option>
            {filter.options.map((option) => (
              <option key={option} value={option}>
                {label(option)}
              </option>
            ))}
          </select>
        )}
      </div>

      <Load
        error={error}
        isLoading={isLoading}
        isEmpty={data?.total === 0}
        empty={search || filterValue ? 'Nothing matches this search.' : `No ${entity} yet.`}
      >
        <div className="panel overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-sm text-muted">
              <tr>
                {columns.map((column) => (
                  <th key={column.header} className="px-4 py-3 font-medium whitespace-nowrap">
                    {column.header}
                  </th>
                ))}
                {canWrite && <th className="px-4 py-3 text-right font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data?.items.map((item) => (
                <tr key={item.id} className="border-t border-line">
                  {columns.map((column) => (
                    <td key={column.header} className="px-4 py-3">
                      {column.cell(item)}
                    </td>
                  ))}
                  {canWrite && (
                    <td className="px-4 py-2 text-right whitespace-nowrap">
                      <button
                        onClick={() => setEdited(item)}
                        aria-label={`Edit ${item.name}`}
                        className="size-11 cursor-pointer text-muted hover:text-fg"
                      >
                        <Pencil size={18} className="mx-auto" aria-hidden />
                      </button>
                      <button
                        onClick={() => {
                          setDeleteError(undefined);
                          setDeleted(item);
                        }}
                        aria-label={`Delete ${item.name}`}
                        className="size-11 cursor-pointer text-muted hover:text-crit"
                      >
                        <Trash2 size={18} className="mx-auto" aria-hidden />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-muted">
          <span>
            {data?.total} in total, page {page} of {pages}
          </span>
          <span className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage(page - 1)} className="button">
              Previous
            </button>
            <button disabled={page >= pages} onClick={() => setPage(page + 1)} className="button">
              Next
            </button>
          </span>
        </div>
      </Load>

      {edited && (
        <Modal
          title={edited === 'new' ? `New ${entity}` : `Edit ${edited.name}`}
          onClose={() => setEdited(undefined)}
        >
          <RecordForm
            fields={fields}
            initial={edited === 'new' ? undefined : (edited as unknown as Record<string, unknown>)}
            onSave={save}
            onCancel={() => setEdited(undefined)}
          />
        </Modal>
      )}

      {deleted && (
        <Modal title={`Delete ${deleted.name}?`} onClose={() => setDeleted(undefined)}>
          <p className="mb-5 text-muted">Everything attached to it is deleted too.</p>
          {deleteError && <ErrorMessage error={deleteError} />}
          <div className="mt-5 flex justify-end gap-3">
            <button onClick={() => setDeleted(undefined)} className="button">
              Cancel
            </button>
            <button onClick={remove} className="button button-main cut">
              Delete {entity}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
