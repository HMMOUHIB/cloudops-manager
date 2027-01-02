import type { ReactNode } from 'react';

const COLORS: Record<string, string> = {
  HEALTHY: 'text-ok',
  RUNNING: 'text-ok',
  ACTIVE: 'text-ok',
  RESOLVED: 'text-ok',
  WARNING: 'text-warn',
  DEGRADED: 'text-warn',
  INVESTIGATING: 'text-warn',
  CRITICAL: 'text-crit',
  OFFLINE: 'text-crit',
  OPEN: 'text-crit',
  MAINTENANCE: 'text-moon',
};

// "ON_PREMISE" becomes "On premise", short names such as AWS or CPU stay as they are
export const label = (value: string) => {
  if (value.length <= 3) return value;
  const text = value.replaceAll('_', ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const time = (date: string) =>
  new Date(date).toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });

export function Status({ value }: { value: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-semibold ${COLORS[value] ?? 'text-muted'}`}>
      <span aria-hidden className="size-2 rotate-45 bg-current" />
      {label(value)}
    </span>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1 className="title">{title}</h1>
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
