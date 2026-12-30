'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { artForPath } from '@/lib/nav';
import { Art } from '../art';

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  const art = artForPath(usePathname());
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 items-center gap-4">
        {art && <Art name={art} className="-ml-2 size-16 sm:size-24" />}
        <div className="min-w-0">
          <h1 className="font-display text-[44px] leading-[0.9] font-extrabold break-words uppercase italic sm:text-[56px]">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** A ruled section: border and heading carry structure, no nested card boxes. */
export function Section({
  title,
  actions,
  children,
  className = '',
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`cut glass border border-line ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          {title && <h2 className="text-[15px] font-bold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function DescriptionList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-3 p-4 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-[12px] text-muted">{label}</dt>
          <dd className="mt-0.5">{value ?? '-'}</dd>
        </div>
      ))}
    </dl>
  );
}
