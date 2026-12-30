import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SignupForm } from './signup-form';

const replace = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ replace, refresh: jest.fn() }) }));

const res = (status: number) => ({ ok: status < 300, status, json: () => Promise.resolve({}) }) as Response;

async function fill(name = 'Mouhib', email = 'm@cloudops.io', password = 'Secret123') {
  const user = userEvent.setup();
  if (name) await user.type(screen.getByLabelText('Name'), name);
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

beforeEach(() => replace.mockClear());

describe('SignupForm', () => {
  it('explains invalid fields without calling the API', async () => {
    const submit = jest.fn();
    render(<SignupForm submit={submit} />);
    await fill('', 'nope', 'short');
    expect(await screen.findAllByRole('alert')).toHaveLength(3);
    expect(submit).not.toHaveBeenCalled();
  });

  it('creates the account and opens the dashboard', async () => {
    const submit = jest.fn(() => Promise.resolve(res(201)));
    render(<SignupForm submit={submit} />);
    await fill();
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    expect(submit).toHaveBeenCalledWith({ name: 'Mouhib', email: 'm@cloudops.io', password: 'Secret123' });
  });

  it.each([
    [403, /Sign-up is closed/],
    [409, /already has an account/],
    [429, /Too many attempts/],
    [502, /API is unreachable/],
  ])('explains API status %i', async (status, pattern) => {
    render(<SignupForm submit={() => Promise.resolve(res(status))} />);
    await fill();
    expect(await screen.findByRole('alert')).toHaveTextContent(pattern);
    expect(replace).not.toHaveBeenCalled();
  });
});
