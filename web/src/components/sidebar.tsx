'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isActive, NAV } from '@/lib/nav';
import { useRole } from '@/lib/use-role';
import { Art } from './art';
import { Logo } from './logo';

export function Sidebar() {
  const pathname = usePathname();
  const { isAdmin } = useRole();

  return (
    <aside className="glass border-0 border-line max-lg:border-b lg:sticky lg:top-0 lg:h-dvh lg:w-61 lg:shrink-0 lg:overflow-y-auto lg:border-r">
      <Link href="/" className="subtitle flex items-center gap-2 px-5 py-3 uppercase">
        <Logo className="size-11" />
        <span className="leading-none">
          CloudOps <span className="lg:block">Manager</span>
        </span>
      </Link>
      <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:gap-4 lg:pt-2">
        {NAV.map(({ group, items }) => (
          <div key={group} className="max-lg:contents">
            {group !== 'Overview' && <p className="mb-1 px-2.5 text-xs text-muted max-lg:hidden">{group}</p>}
            {items
              .filter((item) => !item.adminOnly || isAdmin)
              .map(({ href, label, art }) => {
                const active = isActive(href, pathname);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex h-11 shrink-0 items-center gap-3 px-2.5 font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'cut bg-gradient-to-r from-[#dc0037] to-[#8a0a2b] text-white'
                        : 'text-muted hover:text-fg'
                    }`}
                  >
                    <Art name={art} className="size-8" /> {label}
                  </Link>
                );
              })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
