import Link from 'next/link';
import { ShieldAlert, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { ApiError } from '@/lib/api';
import { Art, type ArtName } from '../art';
import { Button, buttonClass } from './button';

export const Skeleton = ({ className = '' }: { className?: string }) => (
  <div aria-hidden className={`skeleton ${className}`} />
);

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div role="status" aria-label="Loading" className="divide-y divide-line">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-6 px-4 py-3.5">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, hint, action, art = 'cloud' }: { title: string; hint?: string; action?: ReactNode; art?: ArtName }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <Art name={art} className="mb-1 size-20" />
      <p className="text-[15px] font-medium">{title}</p>
      {hint && <p className="max-w-sm text-muted">{hint}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  const apiError = error instanceof ApiError ? error : undefined;
  if (apiError?.status === 403) return <AccessDenied inline />;
  return (
    <div role="alert" className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <TriangleAlert className="size-6 text-crit" aria-hidden />
      <p className="text-[15px] font-medium">
        {apiError?.status === 404 ? 'Not found' : 'This could not be loaded'}
      </p>
      <p className="max-w-md text-muted">{apiError ? apiError.friendly : 'Unexpected error. Try again.'}</p>
      {retry && (
        <Button className="mt-2" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function AccessDenied({ inline }: { inline?: boolean }) {
  return (
    <div className={`flex flex-col items-center gap-2 px-6 text-center ${inline ? 'py-12' : 'py-24'}`}>
      <ShieldAlert className="size-7 text-warn" aria-hidden />
      <h1 className="font-display text-[34px] leading-none font-extrabold uppercase italic">Access denied</h1>
      <p className="max-w-md text-muted">
        Your role does not give you access to this page. Ask an administrator if you need it.
      </p>
      <Link href="/" className={`${buttonClass('secondary')} mt-3`}>
        Back to the dashboard
      </Link>
    </div>
  );
}
