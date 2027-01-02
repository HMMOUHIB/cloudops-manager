'use client';

import {
  AppWindow,
  Bell,
  FolderKanban,
  Gauge,
  Layers,
  LogOut,
  Server,
  Siren,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRole } from '@/lib/use-role';
import { Logo } from './logo';

const LINKS = [
  { href: '/', label: 'Dashboard', Icon: Gauge },
  { href: '/projects', label: 'Projects', Icon: FolderKanban },
  { href: '/environments', label: 'Environments', Icon: Layers },
  { href: '/servers', label: 'Servers', Icon: Server },
  { href: '/applications', label: 'Applications', Icon: AppWindow },
  { href: '/alerts', label: 'Alerts', Icon: Bell },
  { href: '/incidents', label: 'Incidents', Icon: Siren },
  { href: '/teams', label: 'Teams', Icon: Users },
];

async function logout() {
  await fetch('/api/logout', { method: 'POST' });
  window.location.assign('/login');
}

export function Sidebar() {
  const pathname = usePathname();
  const { email } = useRole();

  return (
    <aside className="border-line bg-surface max-lg:border-b lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:border-r">
      <div className="flex items-center gap-3 p-4">
        <Logo />
        <span className="subtitle">CloudOps</span>
      </div>
      <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col">
        {LINKS.map(({ href, label, Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-3 px-3 ${
                active ? 'cut bg-brand font-semibold text-white' : 'text-muted hover:text-fg'
              }`}
            >
              <Icon size={18} aria-hidden /> {label}
            </Link>
          );
        })}
        <button
          onClick={logout}
          className="flex min-h-11 shrink-0 cursor-pointer items-center gap-3 px-3 text-muted hover:text-fg lg:mt-auto"
        >
          <LogOut size={18} aria-hidden /> Sign out
        </button>
      </nav>
      <p className="truncate border-t border-line p-4 text-sm text-muted max-lg:hidden">{email}</p>
    </aside>
  );
}
