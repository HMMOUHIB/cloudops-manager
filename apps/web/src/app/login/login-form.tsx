'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';

export interface LoginFormProps {
  /** injectable for tests */
  submit?: (email: string, password: string) => Promise<Response>;
}

const defaultSubmit = (email: string, password: string) =>
  fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

/**
 * Only same-site relative paths are accepted as a post-login destination (no open redirect).
 * The value is resolved like the browser will: a prefix check alone lets "/\\evil.example" and "/<tab>/evil.example"
 * through, and browsers read both as "//evil.example".
 */
export function safeNext(next: string | null): string {
  const base = 'http://same-site.invalid';
  if (!next?.startsWith('/') || !URL.canParse(next, base)) return '/';
  const url = new URL(next, base);
  return url.origin === base && !url.pathname.startsWith('//') ? url.pathname + url.search + url.hash : '/';
}

export function LoginForm({ submit = defaultSubmit }: LoginFormProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await submit(email.trim(), password);
      if (res.ok) {
        router.replace(safeNext(params.get('next')));
        router.refresh();
        return;
      }
      const body = await res.json().catch(() => ({}));
      setError(
        res.status === 401
          ? 'Incorrect email or password.'
          : res.status === 429
            ? 'Too many attempts. Wait a minute and try again.'
            : res.status === 422
              ? 'Enter a valid email address and password.'
              : res.status === 502
                ? 'The API is unreachable. Check that the backend is running.'
                : (body.message ?? 'Sign-in failed. Try again.'),
      );
    } catch {
      setError('Network error. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex w-full max-w-sm flex-col gap-4" aria-label="Sign in">
      <div>
        <h2 className="font-display text-[44px] leading-none font-extrabold">Sign in</h2>
        <p className="mt-2 text-muted">Use the account your administrator gave you.</p>
      </div>
      {error && (
        <p role="alert" className="rounded-md border border-crit/40 bg-crit/10 px-3 py-2.5 text-crit">
          {error}
        </p>
      )}
      <Field label="Email">
        {(p) => <Input {...p} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />}
      </Field>
      <Field label="Password">
        {(p) => <Input {...p} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
      </Field>
      <Button type="submit" variant="primary" loading={loading}>
        Sign in
      </Button>
    </form>
  );
}
