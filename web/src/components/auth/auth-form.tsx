'use client';

import { type FormEvent, useState } from 'react';
import { ErrorMessage } from '@/components/ui';

interface AuthFormProps {
  // the route of this application to call: /api/login or /api/register
  action: 'login' | 'register';
  button: string;
}

export function AuthForm({ action, button }: AuthFormProps) {
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(false);
  const isNew = action === 'register';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    setError(undefined);

    const response = await fetch(`/api/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
    });
    if (response.ok) return window.location.assign('/');

    const { message } = await response.json();
    setError(new Error(Array.isArray(message) ? message.join(', ') : message));
    setLoading(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">Email</span>
        <input name="email" type="email" autoComplete="email" required className="field" />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">{isNew ? 'Password (8 characters or more)' : 'Password'}</span>
        <input
          name="password"
          type="password"
          minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          required
          className="field"
        />
      </label>
      {error && <ErrorMessage error={error} />}
      <button disabled={loading} className="button button-main cut w-full">
        {loading ? 'One moment…' : button}
      </button>
    </form>
  );
}
