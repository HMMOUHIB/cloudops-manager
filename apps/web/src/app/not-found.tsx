import Link from 'next/link';
import { buttonClass } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-2 px-6 text-center">
      <h1 className="font-display text-[56px] leading-none font-extrabold uppercase italic">Page not found</h1>
      <p className="max-w-md text-muted">This address does not exist. Check the link or go back to the dashboard.</p>
      <Link href="/" className={`${buttonClass('secondary')} mt-3`}>
        Back to the dashboard
      </Link>
    </main>
  );
}
