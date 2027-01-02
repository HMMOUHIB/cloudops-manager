'use client';

import { BellRing, LogOut } from 'lucide-react';
import Link from 'next/link';
import useSWR from 'swr';
import { fetcher } from '@/lib/api';
import type { Dashboard } from '@/lib/types';
import { useRole } from '@/lib/use-role';
import { label } from './ui';

async function logout() {
  await fetch('/api/logout', { method: 'POST' });
  // a full page load, so nothing of this account stays in memory
  window.location.assign('/login');
}

export function Topbar() {
  const { email, role } = useRole();
  const { data } = useSWR<Dashboard>('dashboard', fetcher, { refreshInterval: 15_000 });
  const alerts = data?.openAlerts ?? 0;

  return (
    <div className="flex h-16 items-center gap-5 border-b border-line px-4 text-sm text-muted sm:px-8">
      <p className="mr-auto max-sm:hidden">Simulated metrics</p>
      <Link
        href="/alerts"
        aria-label={`${alerts} open alerts`}
        className={`flex h-11 items-center gap-2 max-sm:mr-auto ${alerts ? 'text-accent' : 'hover:text-fg'}`}
      >
        <BellRing size={18} aria-hidden /> {alerts}
      </Link>
      <p className="truncate max-sm:hidden">
        <span className="text-fg">{email}</span> {role && label(role)}
      </p>
      <button onClick={logout} className="flex h-11 cursor-pointer items-center gap-2 hover:text-fg">
        <LogOut size={18} aria-hidden /> <span className="max-sm:sr-only">Sign out</span>
      </button>
    </div>
  );
}
