import type { ArtName } from '@/components/art';

interface NavItem {
  href: string;
  label: string;
  art: ArtName;
  adminOnly?: boolean;
}

export const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Overview', items: [{ href: '/', label: 'Dashboard', art: 'cloud' }] },
  {
    group: 'Infrastructure',
    items: [
      { href: '/servers', label: 'Servers', art: 'server' },
      { href: '/applications', label: 'Applications', art: 'container' },
      { href: '/environments', label: 'Environments', art: 'layers' },
    ],
  },
  {
    group: 'Operations',
    items: [
      { href: '/alerts', label: 'Alerts', art: 'bell' },
      { href: '/incidents', label: 'Incidents', art: 'siren' },
    ],
  },
  {
    group: 'Workspace',
    items: [
      { href: '/projects', label: 'Projects', art: 'folder' },
      { href: '/teams', label: 'Teams', art: 'users' },
      { href: '/users', label: 'Users and roles', art: 'shield', adminOnly: true },
    ],
  },
];

export const isActive = (href: string, pathname: string) =>
  href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

export const artForPath = (pathname: string) =>
  NAV.flatMap((group) => group.items).find((item) => isActive(item.href, pathname))?.art;
