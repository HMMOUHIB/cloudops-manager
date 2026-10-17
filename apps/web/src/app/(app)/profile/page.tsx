'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { useSWRConfig } from 'swr';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/form';
import { DescriptionList, PageHeader, Section } from '@/components/ui/page';
import { useToast } from '@/components/ui/toast';
import { ApiError, patch, post } from '@/lib/api';
import { useMe } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';

export default function ProfilePage() {
  const { user, isLoading } = useMe();
  const { mutate } = useSWRConfig();
  const router = useRouter();
  const toast = useToast();
  const [name, setName] = useState('');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [pwError, setPwError] = useState<string>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) setName(user.name);
  }, [user]);

  if (isLoading || !user) return <Skeleton className="h-64" />;

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await patch('/users/me', { name: name.trim() });
      await mutate('/auth/me');
      toast.success('Profile saved');
    } catch (err) {
      toast.error(err);
    } finally {
      setBusy(false);
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setPwError(undefined);
    if (next !== confirm) return setPwError('The two new passwords do not match.');
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(next)) return setPwError('Use 8 to 72 characters with at least one letter and one digit.');
    setBusy(true);
    try {
      await post('/users/me/password', { currentPassword: current, newPassword: next });
      toast.success('Password changed. Please sign in again.');
      await fetch('/api/auth/logout', { method: 'POST' });
      router.replace('/login');
    } catch (err) {
      setPwError(err instanceof ApiError ? (err.status === 400 ? err.message : err.friendly) : 'Could not change the password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="My profile" description="Your account details and password." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Account">
          <DescriptionList items={[['Email', user.email], ['Role', <Badge key="r" value={user.role} />], ['Member since', formatDateTime(user.createdAt)]]} />
          <form onSubmit={saveName} className="flex flex-col gap-3 border-t border-line p-4">
            <Field label="Display name">{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} />}</Field>
            <p className="text-[12px] text-muted">Your role can only be changed by an administrator.</p>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={busy} disabled={name.trim().length < 2 || name.trim() === user.name}>
                Save changes
              </Button>
            </div>
          </form>
        </Section>

        <Section title="Change password">
          <form onSubmit={savePassword} className="flex flex-col gap-3 p-4" noValidate>
            {pwError && (
              <p role="alert" className="rounded-md border border-crit/40 bg-crit/10 px-3 py-2.5 text-crit">
                {pwError}
              </p>
            )}
            <Field label="Current password">{(p) => <Input {...p} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />}</Field>
            <Field label="New password" hint="8 characters or more, with a letter and a digit.">{(p) => <Input {...p} type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />}</Field>
            <Field label="Repeat the new password">{(p) => <Input {...p} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}</Field>
            <div className="flex justify-end">
              <Button type="submit" variant="primary" loading={busy} disabled={!current || !next}>
                Change password
              </Button>
            </div>
          </form>
        </Section>
      </div>
    </>
  );
}
