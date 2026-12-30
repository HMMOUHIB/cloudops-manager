'use client';

import { BellRing, LogOut, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import useSWR from 'swr';
import { fetcher } from '@/lib/api';
import { isAdmin, useMe } from '@/lib/auth';
import { isActive, NAV } from '@/lib/nav';
import type { DashboardSummary } from '@/lib/types';
import { Art } from './art';
import { LogoMark } from './logo';
import { IconButton, ThemeToggle } from './theme-toggle';
import { Skeleton } from './ui/feedback';

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useMe();
  const groups = NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.adminOnly || isAdmin(user?.role)) })).filter((g) => g.items.length > 0);

  return (
    <nav aria-label="Main" className="flex flex-col gap-5 px-3 pb-6">
      {groups.map((g) => (
        <div key={g.group}>
          {g.group !== 'Overview' && <p className="mb-1 px-2.5 text-[12px] text-muted">{g.group}</p>}
          <ul className="flex flex-col">
            {g.items.map((i) => {
              const active = isActive(i.href, pathname);
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`cut-sm flex h-11 items-center gap-3 px-2.5 text-[15px] font-medium transition-colors ${
                      active ? 'bg-gradient-to-r from-[#dc0037] to-[#8a0a2b] text-white' : 'text-muted hover:bg-raised/70 hover:text-fg'
                    }`}
                  >
                    <Art name={i.art} className={`size-8 transition-transform duration-200 ${active ? 'scale-115' : 'grayscale-[.35]'}`} />
                    {i.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

const Brand = () => (
  <Link href="/" aria-label="CloudOps Manager home" className="flex items-center gap-2.5 font-display text-[22px] leading-none font-extrabold uppercase italic">
    <LogoMark className="size-8" />
    CloudOps Manager
  </Link>
);

export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useMe();
  const summary = useSWR<DashboardSummary>('/dashboard/summary', fetcher, { refreshInterval: 30_000, revalidateOnFocus: false });
  const activeAlerts = summary.data?.alerts.active ?? 0;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  const initials = (user?.name ?? '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="relative isolate min-h-screen lg:grid lg:grid-cols-[244px_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-accent-solid focus:px-3 focus:py-2 focus:text-accent-fg">
        Skip to content
      </a>
      <div aria-hidden className="wallpaper fixed inset-0 -z-10" />
      <aside className="glass no-scrollbar sticky top-0 hidden h-screen flex-col overflow-y-auto border-r border-line lg:flex">
        <div className="flex h-16 shrink-0 items-center px-5">
          <Brand />
        </div>
        <div className="pt-3">
          <NavList />
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/75" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 overflow-y-auto border-r border-line bg-canvas">
            <div className="flex h-16 items-center justify-between pr-3 pl-5">
              <Brand />
              <IconButton label="Close menu" onClick={() => setOpen(false)}>
                <X className="size-4" />
              </IconButton>
            </div>
            <NavList onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="-ml-2 grid size-11 place-items-center rounded-md text-muted hover:bg-raised hover:text-fg lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <p className="text-[13px] whitespace-nowrap text-muted" title="Metrics are generated by a deterministic simulator, not measured on real machines">
              Simulated metrics
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Link
              href="/alerts?status=OPEN"
              aria-label={`${activeAlerts} active alerts`}
              title="Active alerts"
              className="flex h-10 items-center gap-2 rounded-md px-2.5 text-muted transition-colors hover:bg-raised hover:text-fg"
            >
              <BellRing className={`size-[18px] ${activeAlerts > 0 ? 'text-crit' : ''}`} aria-hidden />
              {activeAlerts > 0 && <span className="text-[14px] font-bold text-crit">{activeAlerts}</span>}
            </Link>
            <ThemeToggle />
            <IconButton label="Sign out" onClick={signOut}>
              <LogOut className="size-[18px]" />
            </IconButton>
            {isLoading ? (
              <Skeleton className="ml-1 size-9" />
            ) : user ? (
              <Link
                href="/profile"
                title={`${user.name} (${user.role.toLowerCase()})`}
                aria-label={`My profile, ${user.name}`}
                className="ml-1 grid size-9 place-items-center cut-sm border border-line text-[13px] font-bold transition-colors hover:bg-raised"
              >
                {initials}
              </Link>
            ) : null}
          </div>
        </div>
        <main id="main" className="mx-auto w-full max-w-[1560px] px-4 pt-8 pb-16 sm:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
