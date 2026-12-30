'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/form';
import { WaitingNote } from '@/components/wake-api';

export interface SignupBody {
  name: string;
  email: string;
  password: string;
}

const defaultSubmit = (body: SignupBody) =>
  fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

type Errors = Partial<Record<keyof SignupBody, string>>;

/** Same rules as the API's RegisterDto, checked first so that most mistakes never leave the page. */
export function validate(v: SignupBody): Errors {
  const e: Errors = {};
  if (v.name.trim().length < 2) e.name = 'Enter your name (2 characters or more).';
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = 'Enter an email like name@example.com.';
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(v.password)) e.password = 'Use 8 to 72 characters with a letter and a digit.';
  return e;
}

export function SignupForm({ submit = defaultSubmit }: { submit?: (body: SignupBody) => Promise<Response> }) {
  const router = useRouter();
  const [values, setValues] = useState<SignupBody>({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const set = (key: keyof SignupBody) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((x) => ({ ...x, [key]: undefined }));
  };

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setLoading(true);
    try {
      const res = await submit({ ...values, name: values.name.trim(), email: values.email.trim() });
      if (res.ok) {
        router.replace('/');
        router.refresh();
        return;
      }
      if (res.status === 409) setErrors({ email: 'This email already has an account. Sign in instead.' });
      else
        setFormError(
          res.status === 403
            ? 'Sign-up is closed on this server. Ask an administrator to create your account.'
            : res.status === 429
              ? 'Too many attempts. Wait a minute and try again.'
              : res.status === 422
                ? 'Check your name, email and password, then try again.'
                : res.status === 502
                  ? 'The API is unreachable. Check that the backend is running.'
                  : 'The account could not be created. Try again.',
        );
    } catch {
      setFormError('Network error. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" aria-label="Create an account">
      {formError && (
        <p role="alert" className="border border-crit/40 bg-crit/10 px-3 py-2.5 text-crit">
          {formError}
        </p>
      )}
      <Field label="Name" error={errors.name}>
        {(p) => <Input {...p} autoComplete="name" maxLength={80} value={values.name} onChange={set('name')} />}
      </Field>
      <Field label="Email" error={errors.email}>
        {(p) => <Input {...p} type="email" autoComplete="username" value={values.email} onChange={set('email')} />}
      </Field>
      <Field label="Password" hint="8 characters or more, with a letter and a digit" error={errors.password}>
        {(p) => <Input {...p} type="password" autoComplete="new-password" maxLength={72} value={values.password} onChange={set('password')} />}
      </Field>
      <Button type="submit" variant="primary" loading={loading} className="h-12 text-[16px]">
        Create account
      </Button>
      <WaitingNote loading={loading} />
      <p className="text-[13px] text-muted">New accounts are read-only. An administrator then adds you to a team or a project.</p>
    </form>
  );
}
