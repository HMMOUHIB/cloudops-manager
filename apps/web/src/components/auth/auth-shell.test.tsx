import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthShell } from './auth-shell';

const push = jest.fn();
let path = '/login';
jest.mock('next/navigation', () => ({
  usePathname: () => path,
  useRouter: () => ({ push, replace: jest.fn(), refresh: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  push.mockClear();
  global.fetch = jest.fn().mockResolvedValue({ ok: true }) as never;
});

it('turns the sign-in form into the sign-up form and changes the address', async () => {
  path = '/login';
  render(<AuthShell />);
  expect(screen.getByRole('form', { name: 'Sign in' })).toBeInTheDocument();
  await userEvent.click(screen.getByRole('link', { name: 'Create one' }));
  expect(push).toHaveBeenCalledWith('/signup', { scroll: false });
  expect(await screen.findByRole('form', { name: 'Create an account' })).toBeInTheDocument();
  expect(screen.queryByRole('form', { name: 'Sign in' })).not.toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('heading', { name: 'Sign up' })).toHaveFocus());
});

it('follows the back button', async () => {
  path = '/signup';
  const { rerender } = render(<AuthShell />);
  path = '/login';
  rerender(<AuthShell />);
  expect(await screen.findByRole('form', { name: 'Sign in' })).toBeInTheDocument();
});
