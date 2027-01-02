import { type ReactNode, Suspense } from 'react';
import { Sidebar } from '@/components/sidebar';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lg:flex">
      <Suspense>
        <Sidebar />
      </Suspense>
      <main className="mx-auto w-full max-w-6xl min-w-0 p-4 py-6 sm:p-8">
        <Suspense>{children}</Suspense>
      </main>
    </div>
  );
}
