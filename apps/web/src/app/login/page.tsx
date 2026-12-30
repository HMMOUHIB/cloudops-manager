import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthPage } from '@/components/auth-page';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <AuthPage model="key" title={['Sign', 'in']} aside={{ text: 'No account yet?', href: '/signup', link: 'Create one' }}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthPage>
  );
}
