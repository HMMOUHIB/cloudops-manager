'use client';

import { type FormEvent, useState } from 'react';
import { Logo } from '@/components/logo';
import { ErrorMessage } from '@/components/ui';

export default function LoginPage() {
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    setError(undefined);

    const response = await fetch('/api/login', {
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
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="w-full max-w-sm">
        <Logo className="mb-6 size-20" />
        <h1 className="title mb-2">CloudOps Manager</h1>
        <p className="mb-8 text-muted">Sign in to see your servers, alerts and incidents.</p>
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm text-muted">Email</span>
            <input name="email" type="email" autoComplete="email" required className="field" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm text-muted">Password</span>
            <input name="password" type="password" autoComplete="current-password" required className="field" />
          </label>
          {error && <ErrorMessage error={error} />}
          <button disabled={loading} className="button button-main cut w-full">
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  );
}
