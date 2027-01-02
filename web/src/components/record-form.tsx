'use client';

import { type FormEvent, useState } from 'react';
import useSWR from 'swr';
import { fetcher } from '@/lib/api';
import type { Page } from '@/lib/types';
import { ErrorMessage, label } from './ui';

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'email' | 'password';
  options?: string[];
  // choices read from the API, for example the projects
  from?: string;
  required?: boolean;
  placeholder?: string;
  only?: 'create' | 'edit';
}

type Values = Record<string, unknown>;

function RemoteSelect({ field, value }: { field: Field; value: string }) {
  const { data } = useSWR<Page<{ id: string; name: string }>>(`${field.from}?limit=100`, fetcher);
  if (!data) return <select className="field" disabled aria-label={field.label} />;
  return (
    <select name={field.name} defaultValue={value} required={field.required} className="field">
      <option value="">Choose…</option>
      {data.items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name}
        </option>
      ))}
    </select>
  );
}

function Input({ field, value }: { field: Field; value: string }) {
  if (field.from) return <RemoteSelect field={field} value={value} />;
  if (field.options) {
    return (
      <select name={field.name} defaultValue={value || field.options[0]} className="field">
        {field.options.map((option) => (
          <option key={option} value={option}>
            {label(option)}
          </option>
        ))}
      </select>
    );
  }
  return (
    <input
      name={field.name}
      type={field.type ?? 'text'}
      defaultValue={value}
      required={field.required}
      placeholder={field.placeholder}
      className="field"
    />
  );
}

interface RecordFormProps {
  fields: Field[];
  initial?: Values;
  onSave: (values: Values) => Promise<unknown>;
  onCancel: () => void;
}

export function RecordForm({ fields, initial, onSave, onCancel }: RecordFormProps) {
  const [error, setError] = useState<Error>();
  const [saving, setSaving] = useState(false);
  const hidden = initial ? 'create' : 'edit';
  const shown = fields.filter((field) => field.only !== hidden);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values: Values = {};
    for (const field of shown) {
      const value = String(form.get(field.name) ?? '').trim();
      if (value || initial) values[field.name] = field.type === 'number' ? Number(value) : value;
    }

    setSaving(true);
    setError(undefined);
    try {
      await onSave(values);
    } catch (cause) {
      setError(cause as Error);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {shown.map((field) => (
        <label key={field.name} className="block space-y-1.5">
          <span className="text-sm text-muted">{field.label}</span>
          <Input field={field} value={String(initial?.[field.name] ?? '')} />
        </label>
      ))}
      {error && <ErrorMessage error={error} />}
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="button">
          Cancel
        </button>
        <button disabled={saving} className="button button-main cut">
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  );
}
