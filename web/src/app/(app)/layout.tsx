import { type ReactNode, Suspense } from 'react';
import { Sidebar } from '@/components/sidebar';
import { Topbar } from '@/components/topbar';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="isolate lg:flex">
      <div aria-hidden className="wallpaper fixed inset-0 -z-10" />
      <Suspense>
        <Sidebar />
      </Suspense>
      <div className="min-w-0 flex-1">
        <Topbar />
        <main className="mx-auto max-w-[1500px] p-4 py-6 sm:p-8">
          <Suspense>{children}</Suspense>
        </main>
      </div>
    </div>
  );
}
