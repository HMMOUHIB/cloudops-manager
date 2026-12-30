import type { Metadata } from 'next';
import { AuthPage } from '@/components/auth-page';
import { SignupForm } from './signup-form';

export const metadata: Metadata = { title: 'Create an account' };

export default function SignupPage() {
  return (
    <AuthPage model="rocket" title={['Sign', 'up']} aside={{ text: 'Already have an account?', href: '/login', link: 'Sign in' }}>
      <SignupForm />
    </AuthPage>
  );
}
