'use client';

import {
  Activity,
  AppWindow,
  Bell,
  BellRing,
  Boxes,
  FolderKanban,
  Gauge,
  Layers,
  LogOut,
  Menu,
  Moon,
  Server,
  Siren,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Fragment, type ReactNode, useEffect, useState } from 'react';
import useSWR from 'swr';
import { fetcher } from '@/lib/api';
import { isAdmin, useMe } from '@/lib/auth';
import type { DashboardSummary } from '@/lib/types';
import { Skeleton } from './ui/feedback';

interface NavItem {
  href: string;
  label: string;
  /** short label under the icon of the rail */
  short: string;
  icon: typeof Gauge;
  adminOnly?: boolean;
}

// Groups are separated by a divider on the rail and carry a heading in the mobile drawer.
const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Overview', items: [{ href: '/', label: 'Dashboard', short: 'Home', icon: Gauge }] },
  {
    group: 'Infrastructure',
    items: [
      { href: '/servers', label: 'Servers', short: 'Servers', icon: Server },
      { href: '/applications', label: 'Applications', short: 'Apps', icon: AppWindow },
      { href: '/environments', label: 'Environments', short: 'Envs', icon: Layers },
    ],
  },
  {
    group: 'Operations',
    items: [
      { href: '/monitoring', label: 'Monitoring', short: 'Monitor', icon: Activity },
      { href: '/alerts', label: 'Alerts', short: 'Alerts', icon: BellRing },
      { href: '/alert-rules', label: 'Alert rules', short: 'Rules', icon: Bell },
      { href: '/incidents', label: 'Incidents', short: 'Incidents', icon: Siren },
    ],
  },
  {
    group: 'Workspace',
    items: [
      { href: '/projects', label: 'Projects', short: 'Projects', icon: FolderKanban },
      { href: '/teams', label: 'Teams', short: 'Teams', icon: Users },
    ],
  },
  { group: 'Administration', items: [{ href: '/users', label: 'Users and roles', short: 'Users', icon: UserCog, adminOnly: true }] },
];

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-fg"
    >
      {children}
    </button>
  );
}

function ThemeToggle() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  }, []);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      // storage unavailable: the choice just will not persist
    }
    setTheme(next);
  };
  return (
    <IconButton label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggle}>
      {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
    </IconButton>
  );
}

function NavList({ variant, onNavigate }: { variant: 'rail' | 'drawer'; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useMe();
  const groups = NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.adminOnly || isAdmin(user?.role)) })).filter((g) => g.items.length > 0);

  return (
    <nav aria-label="Main" className={variant === 'rail' ? 'flex flex-col items-center gap-1 px-2 pb-4' : 'flex flex-col gap-4 px-3 pb-6'}>
      {groups.map((g, gi) => (
        <Fragment key={g.group}>
          {variant === 'rail' ? (
            gi > 0 && <span aria-hidden className="my-1.5 h-px w-8 bg-line" />
          ) : (
            <p className="px-2 pt-1 text-[12px] font-semibold text-muted">{g.group}</p>
          )}
          <ul className={variant === 'rail' ? 'flex flex-col items-center gap-1' : 'flex flex-col gap-0.5'}>
            {g.items.map((i) => {
              const active = i.href === '/' ? pathname === '/' : pathname.startsWith(i.href);
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    onClick={onNavigate}
                    aria-label={i.label}
                    title={i.label}
                    aria-current={active ? 'page' : undefined}
                    className={
                      variant === 'rail'
                        ? `flex w-[68px] flex-col items-center gap-1 rounded-2xl py-2 text-[10.5px] font-semibold transition-colors ${
                            active ? 'bg-accent/15 text-accent' : 'text-muted hover:bg-raised hover:text-fg'
                          }`
                        : `flex items-center gap-3 rounded-2xl px-3 py-2.5 font-semibold transition-colors ${
                            active ? 'bg-accent/15 text-accent' : 'text-muted hover:bg-raised hover:text-fg'
                          }`
                    }
                  >
                    <i.icon className={variant === 'rail' ? 'size-[21px]' : 'size-[18px]'} aria-hidden />
                    <span aria-hidden>{variant === 'rail' ? i.short : i.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Fragment>
      ))}
    </nav>
  );
}

const Logo = () => (
  <Link href="/" aria-label="CloudOps Manager home" className="grid size-11 place-items-center rounded-2xl text-accent">
    <Boxes className="size-7" aria-hidden />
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
    <div className="min-h-screen lg:p-5">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-accent-solid focus:px-3 focus:py-2 focus:text-accent-fg">
        Skip to content
      </a>
      <div className="bg-canvas lg:grid lg:h-[calc(100vh-2.5rem)] lg:grid-cols-[92px_1fr] lg:overflow-hidden lg:rounded-[32px] lg:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)]">
        <aside className="hidden flex-col overflow-hidden bg-rail lg:flex">
          <div className="flex justify-center py-5">
            <Logo />
          </div>
          <div className="no-scrollbar flex-1 overflow-y-auto">
            <NavList variant="rail" />
          </div>
        </aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-72 overflow-y-auto rounded-r-3xl bg-rail">
              <div className="flex items-center justify-between px-4 py-4">
                <span className="flex items-center gap-2 font-extrabold">
                  <Boxes className="size-6 text-accent" aria-hidden />
                  CloudOps Manager
                </span>
                <IconButton label="Close menu" onClick={() => setOpen(false)}>
                  <X className="size-4" />
                </IconButton>
              </div>
              <NavList variant="drawer" onNavigate={() => setOpen(false)} />
            </aside>
          </div>
        )}

        <div className="min-w-0 lg:overflow-y-auto">
          <div className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 bg-canvas/85 px-4 backdrop-blur sm:px-8">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Open menu"
                aria-expanded={open}
                onClick={() => setOpen(true)}
                className="grid size-10 place-items-center rounded-full text-muted hover:bg-raised hover:text-fg lg:hidden"
              >
                <Menu className="size-5" />
              </button>
              <p
                className="flex items-center gap-2 rounded-full bg-raised px-3 py-1 text-[12px] font-semibold whitespace-nowrap text-muted"
                title="Metrics are generated by a deterministic simulator, not measured on real machines"
              >
                <span aria-hidden className="size-2 rounded-full bg-warn" style={{ animation: 'pulse-dot 2.4s ease-in-out infinite' }} />
                Simulated metrics
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Link
                href="/alerts?status=OPEN"
                aria-label={`${activeAlerts} active alerts`}
                title="Active alerts"
                className="relative grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-raised hover:text-fg"
              >
                <BellRing className="size-[18px]" aria-hidden />
                {activeAlerts > 0 && (
                  <span className="absolute top-1 right-0.5 grid min-w-[18px] place-items-center rounded-full bg-crit px-1 text-[10px] leading-[18px] font-bold text-white">
                    {activeAlerts}
                  </span>
                )}
              </Link>
              <ThemeToggle />
              <IconButton label="Sign out" onClick={signOut}>
                <LogOut className="size-[18px]" />
              </IconButton>
              {isLoading ? (
                <Skeleton className="ml-1 size-10 rounded-full" />
              ) : user ? (
                <Link
                  href="/profile"
                  title={`${user.name} (${user.role.toLowerCase()})`}
                  aria-label={`My profile, ${user.name}`}
                  className="ml-1 grid size-10 place-items-center rounded-full bg-accent-solid text-[13px] font-extrabold text-accent-fg ring-2 ring-accent/40"
                >
                  {initials}
                </Link>
              ) : null}
            </div>
          </div>
          <main id="main" className="mx-auto w-full max-w-[1500px] px-4 pt-2 pb-10 sm:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
