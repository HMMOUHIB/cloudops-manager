'use client';

import { Plus, Search } from 'lucide-react';
import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import useSWR from 'swr';
import { ApiError, del, fetcher, patch, post, withQuery } from '@/lib/api';
import type { Page } from '@/lib/types';
import { Button } from './ui/button';
import { Checkbox, Field, Input, Select, Textarea } from './ui/form';
import { Modal } from './ui/modal';
import { PageHeader, Section } from './ui/page';
import { type Column, DataTable, Pagination } from './ui/table';
import { useToast } from './ui/toast';

type Option = { value: string; label: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- option sources are heterogeneous API resources
type OptionsFrom = { path: string; label?: (item: any) => string };

export interface FieldDef {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'select' | 'checkbox' | 'password' | 'email';
  required?: boolean;
  hint?: string;
  placeholder?: string;
  options?: Option[];
  optionsFrom?: OptionsFrom;
  /** Label of the empty choice of an optional select */
  emptyOption?: string;
  /** Only show in this mode (default both) */
  mode?: 'create' | 'edit';
  /** Empty value is sent as null on edit, so the field can be cleared */
  nullable?: boolean;
  defaultValue?: string | boolean;
  min?: number;
  max?: number;
}

export interface FilterDef {
  name: string;
  label: string;
  options?: Option[];
  optionsFrom?: OptionsFrom;
}

type Values = Record<string, string | boolean>;

function useOptions(source: { options?: Option[]; optionsFrom?: OptionsFrom }): Option[] {
  const { data } = useSWR<Page<{ id: string; name?: string }> | { id: string; name?: string }[]>(
    source.optionsFrom ? withQuery(source.optionsFrom.path, { limit: 100, sortBy: 'name', order: 'asc' }) : null,
    fetcher,
  );
  if (source.options) return source.options;
  const label = source.optionsFrom?.label ?? ((item: { name?: string }) => item.name ?? '');
  const items = Array.isArray(data) ? data : (data?.items ?? []);
  return items.map((item) => ({ value: item.id, label: label(item) }));
}

function FieldControl({
  def,
  value,
  error,
  onChange,
}: {
  def: FieldDef;
  value: string | boolean;
  error?: string;
  onChange: (v: string | boolean) => void;
}) {
  const options = useOptions(def);
  if (def.type === 'checkbox') {
    return <Checkbox label={def.label} checked={value === true} onChange={(e) => onChange(e.target.checked)} />;
  }
  return (
    <Field label={def.required ? def.label : `${def.label} (optional)`} hint={def.hint} error={error}>
      {(p) =>
        def.type === 'select' ? (
          <Select {...p} value={String(value)} onChange={(e) => onChange(e.target.value)}>
            {!def.required && <option value="">{def.emptyOption ?? 'None'}</option>}
            {def.required && value === '' && <option value="">Select...</option>}
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        ) : def.type === 'textarea' ? (
          <Textarea {...p} value={String(value)} placeholder={def.placeholder} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <Input
            {...p}
            type={def.type}
            min={def.min}
            max={def.max}
            value={String(value)}
            placeholder={def.placeholder}
            autoComplete={def.type === 'password' ? 'new-password' : 'off'}
            onChange={(e) => onChange(e.target.value)}
          />
        )
      }
    </Field>
  );
}

function initialValues(fields: FieldDef[], row?: Record<string, unknown>): Values {
  const values: Values = {};
  for (const f of fields) {
    const current = row?.[f.name];
    values[f.name] =
      f.type === 'checkbox'
        ? typeof current === 'boolean'
          ? current
          : f.defaultValue === true
        : current !== undefined && current !== null
          ? String(current)
          : typeof f.defaultValue === 'string'
            ? f.defaultValue
            : '';
  }
  return values;
}

function toPayload(fields: FieldDef[], values: Values, mode: 'create' | 'edit') {
  const body: Record<string, unknown> = {};
  for (const f of fields) {
    const v = values[f.name];
    if (f.type === 'checkbox') body[f.name] = v === true;
    else if (v === '' || v === undefined) {
      if (mode === 'edit' && f.nullable) body[f.name] = null;
    } else body[f.name] = f.type === 'number' ? Number(v) : v;
  }
  return body;
}

export interface CrudPageProps<T extends { id: string }> {
  title: string;
  description: string;
  /** API collection path, e.g. /servers */
  path: string;
  entity: string;
  columns: Column<T>[];
  fields: FieldDef[];
  filters?: FilterDef[];
  defaultSort: { sortBy: string; order: 'asc' | 'desc' };
  searchPlaceholder?: string;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  rowHref?: (row: T) => string;
  emptyHint?: string;
  /** Maps a row to form values when its shape differs from the form (nested relations) */
  toFormRow?: (row: T) => Record<string, unknown>;
  refreshInterval?: number;
  extraActions?: ReactNode;
  /** Extra fixed query parameters */
  baseQuery?: Record<string, string>;
  /** Filter values applied on first render (e.g. from the URL) */
  initialFilters?: Record<string, string>;
  /** Extra per-row buttons (e.g. Acknowledge); call refresh() after an action */
  rowActions?: (row: T, refresh: () => Promise<unknown>) => ReactNode;
}

export function CrudPage<T extends { id: string }>(props: CrudPageProps<T>) {
  const { path, entity, fields, filters = [], defaultSort } = props;
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [filterValues, setFilterValues] = useState<Record<string, string>>(props.initialFilters ?? {});
  const [sort, setSort] = useState(defaultSort);
  const [editing, setEditing] = useState<T | 'new' | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const key = withQuery(path, { page, limit: 15, search, ...sort, ...filterValues, ...props.baseQuery });
  const { data, error, isLoading, isValidating, mutate } = useSWR<Page<T>>(key, fetcher, {
    keepPreviousData: true,
    refreshInterval: props.refreshInterval,
  });

  const columns: Column<T>[] = [...props.columns];
  if (props.canEdit || props.canDelete || props.rowActions) {
    columns.push({
      header: 'Actions',
      className: 'w-40 text-right',
      cell: (row) => (
        <div className="flex justify-end gap-1.5">
          {props.rowActions?.(row, () => mutate())}
          {props.canEdit && (
            <Button size="sm" variant="ghost" onClick={() => setEditing(row)} aria-label={`Edit ${entity}`}>
              Edit
            </Button>
          )}
          {props.canDelete && (
            <Button size="sm" variant="ghost" className="hover:text-crit" onClick={() => setDeleting(row)} aria-label={`Delete ${entity}`}>
              Delete
            </Button>
          )}
        </div>
      ),
    });
  }

  const hasFilters = Boolean(search) || Object.values(filterValues).some(Boolean);

  return (
    <>
      <PageHeader
        title={props.title}
        description={props.description}
        actions={
          <>
            {props.extraActions}
            {props.canCreate && (
              <Button variant="primary" onClick={() => setEditing('new')}>
                <Plus className="size-4" aria-hidden />
                New {entity}
              </Button>
            )}
          </>
        }
      />
      <Section>
        <div className="flex flex-wrap items-end gap-3 border-b border-line p-4">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input
              type="search"
              aria-label="Search"
              placeholder={props.searchPlaceholder ?? 'Search'}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="pl-9"
            />
          </div>
          {filters.map((f) => (
            <FilterSelect
              key={f.name}
              def={f}
              value={filterValues[f.name] ?? ''}
              onChange={(v) => {
                setFilterValues((s) => ({ ...s, [f.name]: v }));
                setPage(1);
              }}
            />
          ))}
          {hasFilters && (
            <Button
              variant="ghost"
              onClick={() => {
                setSearchInput('');
                setFilterValues({});
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
        <DataTable
          columns={columns}
          rows={data?.items}
          loading={isLoading || isValidating}
          error={error}
          retry={() => mutate()}
          sort={sort}
          onSort={(sortBy) => {
            setSort((s) => ({ sortBy, order: s.sortBy === sortBy && s.order === 'asc' ? 'desc' : 'asc' }));
            setPage(1);
          }}
          rowHref={props.rowHref}
          empty={
            hasFilters
              ? { title: `No ${entity} matches these filters`, hint: 'Change or clear the filters to see more.' }
              : {
                  title: `No ${entity} yet`,
                  hint: props.emptyHint,
                  action: props.canCreate ? (
                    <Button variant="primary" onClick={() => setEditing('new')}>
                      New {entity}
                    </Button>
                  ) : undefined,
                }
          }
        />
        <Pagination meta={data?.meta} onPage={setPage} />
      </Section>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? `New ${entity}` : `Edit ${entity}`}>
        {editing !== null && (
          <EntityForm
            fields={fields}
            row={editing === 'new' ? undefined : (props.toFormRow?.(editing) ?? (editing as Record<string, unknown>))}
            entity={entity}
            onCancel={() => setEditing(null)}
            onSubmit={async (values) => {
              const mode = editing === 'new' ? 'create' : 'edit';
              const body = toPayload(fields.filter((f) => !f.mode || f.mode === mode), values, mode);
              if (editing === 'new') await post(path, body);
              else await patch(`${path}/${editing.id}`, body);
              toast.success(mode === 'create' ? `${cap(entity)} created` : `${cap(entity)} saved`);
              setEditing(null);
              await mutate();
            }}
          />
        )}
      </Modal>

      <Modal open={deleting !== null} onClose={() => setDeleting(null)} title={`Delete ${entity}`}>
        {deleting && (
          <ConfirmDelete
            entity={entity}
            onCancel={() => setDeleting(null)}
            onConfirm={async () => {
              try {
                await del(`${path}/${deleting.id}`);
                toast.success(`${cap(entity)} deleted`);
                setDeleting(null);
                if (data?.items.length === 1 && page > 1) setPage(page - 1);
                await mutate();
              } catch (e) {
                toast.error(e);
                setDeleting(null);
              }
            }}
          />
        )}
      </Modal>
    </>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function FilterSelect({ def, value, onChange }: { def: FilterDef; value: string; onChange: (v: string) => void }) {
  const options = useOptions(def);
  return (
    <div className="flex min-w-36 flex-col gap-1">
      <label className="text-[12px] text-muted" htmlFor={`f-${def.name}`}>
        {def.label}
      </label>
      <Select id={`f-${def.name}`} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    </div>
  );
}

function EntityForm({
  fields,
  row,
  entity,
  onSubmit,
  onCancel,
}: {
  fields: FieldDef[];
  row?: Record<string, unknown>;
  entity: string;
  onSubmit: (values: Values) => Promise<void>;
  onCancel: () => void;
}) {
  const mode = row ? 'edit' : 'create';
  const visible = fields.filter((f) => !f.mode || f.mode === mode);
  const [values, setValues] = useState<Values>(() => initialValues(visible, row));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const local: Record<string, string> = {};
    for (const f of visible) {
      const v = values[f.name];
      if (f.required && f.type !== 'checkbox' && (v === '' || v === undefined)) local[f.name] = 'This field is required.';
      if (f.type === 'number' && v !== '' && Number.isNaN(Number(v))) local[f.name] = 'Enter a number.';
    }
    setFieldErrors(local);
    setFormError(undefined);
    if (Object.keys(local).length > 0) return;
    setSaving(true);
    try {
      await onSubmit(values);
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        // DTO messages start with the property name: attach them to the matching field when possible
        const mapped: Record<string, string> = {};
        const rest: string[] = [];
        for (const msg of e.details) {
          const f = visible.find((x) => msg.startsWith(`${x.name} `));
          if (f) mapped[f.name] = msg.slice(f.name.length + 1).replace(/^./, (c) => c.toUpperCase());
          else rest.push(msg);
        }
        setFieldErrors(mapped);
        setFormError(rest.length ? rest.join(' · ') : Object.keys(mapped).length ? undefined : e.friendly);
      } else {
        setFormError(e instanceof ApiError ? e.friendly : `Could not save the ${entity}. Try again.`);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      {formError && (
        <p role="alert" className="rounded-md border border-crit/40 bg-crit/10 px-3 py-2.5 text-crit">
          {formError}
        </p>
      )}
      {visible.map((f) => (
        <FieldControl
          key={f.name}
          def={f}
          value={values[f.name]}
          error={fieldErrors[f.name]}
          onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))}
        />
      ))}
      <div className="mt-2 flex justify-end gap-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" loading={saving}>
          {mode === 'create' ? `Create ${entity}` : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}

function ConfirmDelete({ entity, onConfirm, onCancel }: { entity: string; onConfirm: () => Promise<void>; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <p>
        This permanently deletes the {entity} and everything that belongs to it. This cannot be undone.
      </p>
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>Keep {entity}</Button>
        <Button
          variant="danger"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            await onConfirm();
            setBusy(false);
          }}
        >
          Delete {entity}
        </Button>
      </div>
    </div>
  );
}
