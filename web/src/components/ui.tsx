'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { artForPath } from '@/lib/nav';
import { Art } from './art';

const TONES = {
  ok: 'border-line text-ok',
  warn: 'border-warn/30 bg-warn/10 text-warn',
  crit: 'border-[#c80032] bg-[#c80032] text-white',
  off: 'border-line bg-raised text-muted',
};

const TONE_OF: Record<string, keyof typeof TONES> = {
  HEALTHY: 'ok',
  RUNNING: 'ok',
  ACTIVE: 'ok',
  RESOLVED: 'ok',
  WARNING: 'warn',
  DEGRADED: 'warn',
  INVESTIGATING: 'warn',
  CRITICAL: 'crit',
  OFFLINE: 'crit',
  OPEN: 'crit',
};

// "ON_PREMISE" becomes "On premise", short names such as AWS or CPU stay as they are
export const label = (value: string) => {
  if (value.length <= 3) return value;
  const text = value.replaceAll('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const time = (date: string) =>
  new Date(date).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });

// The colour is never the only signal: the status is always written.
export function Status({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONES[TONE_OF[value] ?? 'off']}`}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label(value)}
    </span>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  const art = artForPath(usePathname());
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        {art && <Art name={art} className="-ml-2 size-16 sm:size-20" />}
        <h1 className="title uppercase sm:text-6xl">{title}</h1>
      </div>
      {children}
    </header>
  );
}

export function ErrorMessage({ error }: { error: Error }) {
  return (
    <p role="alert" className="border-l-4 border-crit bg-surface p-4 text-crit">
      {error.message}
    </p>
  );
}

interface LoadProps {
  error?: Error;
  isLoading: boolean;
  isEmpty?: boolean;
  empty?: string;
  children: ReactNode;
}

// Every list goes through the same four states: loading, error, empty, ready.
export function Load({ error, isLoading, isEmpty, empty, children }: LoadProps) {
  if (error) return <ErrorMessage error={error} />;
  if (isLoading) {
    return (
      <div role="status" aria-label="Loading" className="space-y-3">
        {[1, 2, 3].map((row) => (
          <div key={row} className="h-14 animate-pulse bg-surface motion-reduce:animate-none" />
        ))}
      </div>
    );
  }
  if (isEmpty) return <p className="panel p-8 text-center text-muted">{empty}</p>;
  return children;
}
