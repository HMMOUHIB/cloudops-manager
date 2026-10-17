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
import { type ReactNode, useEffect, useState } from 'react';
import { isAdmin, useMe } from '@/lib/auth';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/feedback';

const NAV: { group: string; items: { href: string; label: string; icon: typeof Gauge; adminOnly?: boolean }[] }[] = [
  { group: 'Overview', items: [{ href: '/', label: 'Dashboard', icon: Gauge }] },
  {
    group: 'Infrastructure',
    items: [
      { href: '/servers', label: 'Servers', icon: Server },
      { href: '/applications', label: 'Applications', icon: AppWindow },
      { href: '/environments', label: 'Environments', icon: Layers },
    ],
  },
  {
    group: 'Operations',
    items: [
      { href: '/monitoring', label: 'Monitoring', icon: Activity },
      { href: '/alerts', label: 'Alerts', icon: BellRing },
      { href: '/alert-rules', label: 'Alert rules', icon: Bell },
      { href: '/incidents', label: 'Incidents', icon: Siren },
    ],
  },
  {
    group: 'Workspace',
    items: [
      { href: '/projects', label: 'Projects', icon: FolderKanban },
      { href: '/teams', label: 'Teams', icon: Users },
    ],
  },
  { group: 'Administration', items: [{ href: '/users', label: 'Users and roles', icon: UserCog, adminOnly: true }] },
];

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
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      className="rounded-md p-2 text-muted hover:bg-raised hover:text-fg"
    >
      {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user } = useMe();
  return (
    <nav aria-label="Main" className="flex flex-col gap-5 px-3 pb-6">
      {NAV.filter((g) => g.items.some((i) => !i.adminOnly || isAdmin(user?.role))).map((g) => (
        <div key={g.group}>
          <p className="px-2 pb-1.5 text-[12px] text-muted">{g.group}</p>
          <ul className="flex flex-col gap-0.5">
            {g.items
              .filter((i) => !i.adminOnly || isAdmin(user?.role))
              .map((i) => {
                const active = i.href === '/' ? pathname === '/' : pathname.startsWith(i.href);
                return (
                  <li key={i.href}>
                    <Link
                      href={i.href}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-2.5 rounded-md px-2 py-2 transition-colors ${
                        active ? 'bg-accent/12 font-medium text-accent' : 'text-muted hover:bg-raised hover:text-fg'
                      }`}
                    >
                      <i.icon className="size-4 shrink-0" aria-hidden />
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
  <Link href="/" className="flex items-center gap-2.5 px-5 py-5 font-semibold">
    <Boxes className="size-5 text-accent" aria-hidden />
    CloudOps Manager
  </Link>
);

export function Shell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useMe();

  useEffect(() => setOpen(false), [pathname]);

  const signOut = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-fg">
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-screen overflow-y-auto border-r border-line bg-surface lg:block">
        <Brand />
        <NavList />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 overflow-y-auto border-r border-line bg-surface">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button type="button" aria-label="Close menu" onClick={() => setOpen(false)} className="rounded p-2 text-muted hover:text-fg">
                <X className="size-4" />
              </button>
            </div>
            <NavList onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-canvas/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="rounded-md p-2 text-muted hover:bg-raised hover:text-fg lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <p className="flex items-center gap-2 text-[13px] text-muted" title="Metrics are generated by a deterministic simulator, not measured on real machines">
              <span aria-hidden className="size-2 rounded-full bg-warn" style={{ animation: 'pulse-dot 2.4s ease-in-out infinite' }} />
              Simulated metrics
            </p>
          </div>
          <div className="flex items-center gap-1 sm:gap-3">
            <ThemeToggle />
            {isLoading ? (
              <Skeleton className="h-5 w-28" />
            ) : user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link href="/profile" className="hover:text-accent hover:underline">
                  {user.name}
                </Link>
                <Badge value={user.role} />
              </div>
            ) : null}
            <button type="button" onClick={signOut} className="flex items-center gap-1.5 rounded-md px-2.5 py-2 text-muted hover:bg-raised hover:text-fg">
              <LogOut className="size-4" aria-hidden />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
        <main id="main" className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
