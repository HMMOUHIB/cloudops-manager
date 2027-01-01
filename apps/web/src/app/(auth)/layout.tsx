import type { ReactNode } from 'react';
import { AuthShell } from '@/components/auth/auth-shell';

/** Sign-in and sign-up share this layout, so going from one to the other animates the picture instead of loading a page. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AuthShell />
      {children}
    </>
  );
}
