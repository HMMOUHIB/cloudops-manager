'use client';

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { EmptyState, ErrorState, TableSkeleton } from './feedback';

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  /** API sort field; makes the header a sort button */
  sortKey?: string;
  className?: string;
}

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  loading,
  error,
  retry,
  empty,
  sort,
  onSort,
  rowHref,
}: {
  columns: Column<T>[];
  rows: T[] | undefined;
  loading?: boolean;
  error?: unknown;
  retry?: () => void;
  empty: { title: string; hint?: string; action?: ReactNode };
  sort?: { sortBy: string; order: 'asc' | 'desc' };
  onSort?: (sortBy: string) => void;
  rowHref?: (row: T) => string;
}) {
  if (error) return <ErrorState error={error} retry={retry} />;
  if (loading && !rows) return <TableSkeleton cols={columns.length} />;
  if (rows && rows.length === 0) return <EmptyState {...empty} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="border-b border-line/70 text-[12px] text-muted">
            {columns.map((c) => {
              const active = sort?.sortBy === c.sortKey;
              return (
                <th
                  key={c.header}
                  scope="col"
                  aria-sort={active ? (sort?.order === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={`px-4 py-2.5 font-medium ${c.className ?? ''}`}
                >
                  {c.sortKey && onSort ? (
                    <button type="button" onClick={() => onSort(c.sortKey!)} className="inline-flex items-center gap-1 hover:text-fg">
                      {c.header}
                      {active && (sort?.order === 'asc' ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />)}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className={loading ? 'opacity-60 transition-opacity' : ''}>
          {rows?.map((row) => (
            <tr key={row.id} className="border-b border-line/60 last:border-0 hover:bg-raised/50">
              {columns.map((c, i) => (
                <td key={c.header} className={`px-4 py-3 align-middle ${c.className ?? ''}`}>
                  {i === 0 && rowHref ? (
                    <Link href={rowHref(row)} className="font-medium text-fg hover:text-accent hover:underline">
                      {c.cell(row)}
                    </Link>
                  ) : (
                    c.cell(row)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({
  meta,
  onPage,
}: {
  meta: { page: number; limit: number; total: number; totalPages: number } | undefined;
  onPage: (page: number) => void;
}) {
  if (!meta || meta.total === 0) return null;
  const from = (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.total, meta.page * meta.limit);
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[13px] text-muted">
      <span>
        {from}-{to} of {meta.total}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          aria-label="Previous page"
          disabled={meta.page <= 1}
          onClick={() => onPage(meta.page - 1)}
          className="rounded p-1.5 hover:bg-raised hover:text-fg disabled:opacity-40"
        >
          <ChevronLeft className="size-4" />
        </button>
        <span className="px-2">
          Page {meta.page} of {meta.totalPages}
        </span>
        <button
          type="button"
          aria-label="Next page"
          disabled={meta.page >= meta.totalPages}
          onClick={() => onPage(meta.page + 1)}
          className="rounded p-1.5 hover:bg-raised hover:text-fg disabled:opacity-40"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </nav>
  );
}
