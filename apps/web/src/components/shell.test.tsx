import { render, screen } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { Shell } from './shell';

jest.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ replace: jest.fn(), refresh: jest.fn() }),
}));

function renderAs(role: string) {
  const json = (body: unknown) => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) });
  global.fetch = ((url: string) =>
    String(url).includes('/dashboard/summary')
      ? json({ alerts: { active: 3 } })
      : json({ id: 'u', name: 'Test User', email: 't@x.io', role, isActive: true })) as never;
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <Shell>
        <p>content</p>
      </Shell>
    </SWRConfig>,
  );
}

describe('role-aware navigation', () => {
  it('shows user administration only to ADMIN', async () => {
    renderAs('ADMIN');
    expect((await screen.findAllByRole('link', { name: 'Users and roles' })).length).toBeGreaterThan(0);
  });

  it.each(['DEVOPS', 'VIEWER'])('hides user administration from %s', async (role) => {
    renderAs(role);
    await screen.findByRole('link', { name: 'My profile, Test User' });
    expect(screen.queryByRole('link', { name: 'Users and roles' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Servers' }).length).toBeGreaterThan(0);
  });

  it('shows the number of active alerts on the bell', async () => {
    renderAs('VIEWER');
    expect(await screen.findByRole('link', { name: '3 active alerts' })).toBeInTheDocument();
  });

  it('labels the data honestly as simulated', async () => {
    renderAs('VIEWER');
    expect(await screen.findByText('Simulated metrics')).toBeInTheDocument();
  });
});
