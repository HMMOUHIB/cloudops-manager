import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm, safeNext } from './login-form';

const replace = jest.fn();
const refresh = jest.fn();
let nextParam: string | null = null;

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh }),
  useSearchParams: () => ({ get: (k: string) => (k === 'next' ? nextParam : null) }),
}));

const res = (status: number, body: unknown = {}) => ({ ok: status < 300, status, json: () => Promise.resolve(body) }) as Response;

async function fillAndSubmit(email = 'admin@cloudops.local', password = 'secret-pass') {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

beforeEach(() => {
  replace.mockClear();
  refresh.mockClear();
  nextParam = null;
});

describe('LoginForm', () => {
  it('asks for both fields before calling the API', async () => {
    const submit = jest.fn();
    render(<LoginForm submit={submit} />);
    await fillAndSubmit('', '');
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter your email and password.');
    expect(submit).not.toHaveBeenCalled();
  });

  it('shows a clear message on wrong credentials (401) and stays on the page', async () => {
    render(<LoginForm submit={() => Promise.resolve(res(401))} />);
    await fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
    expect(replace).not.toHaveBeenCalled();
  });

  it.each([
    [429, /Too many attempts/],
    [502, /API is unreachable/],
    [422, /valid email/],
  ])('explains API status %i', async (status, pattern) => {
    render(<LoginForm submit={() => Promise.resolve(res(status))} />);
    await fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent(pattern);
  });

  it('reports a network failure', async () => {
    render(<LoginForm submit={() => Promise.reject(new Error('offline'))} />);
    await fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent(/Network error/);
  });

  it('redirects to the dashboard after a successful sign-in', async () => {
    const submit = jest.fn(() => Promise.resolve(res(200, { user: {} })));
    render(<LoginForm submit={submit} />);
    await fillAndSubmit();
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    expect(submit).toHaveBeenCalledWith('admin@cloudops.local', 'secret-pass');
  });

  it('goes back to the page the user came from', async () => {
    nextParam = '/servers?status=OFFLINE';
    render(<LoginForm submit={() => Promise.resolve(res(200))} />);
    await fillAndSubmit();
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/servers?status=OFFLINE'));
  });
});

describe('safeNext (open redirect protection)', () => {
  it.each([
    ['/servers', '/servers'],
    [null, '/'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    ['javascript:alert(1)', '/'],
    ['/\\evil.example', '/'],
    ['/\t/evil.example', '/'],
    ['/.//evil.example', '/'],
  ])('%s -> %s', (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });
});
