import type { Metadata } from 'next';
import { Boxes } from 'lucide-react';
import { Suspense } from 'react';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="hidden flex-col justify-between border-r border-line bg-surface p-12 lg:flex">
        <p className="flex items-center gap-2.5 font-semibold">
          <Boxes className="size-5 text-accent" aria-hidden />
          CloudOps Manager
        </p>
        <div className="max-w-md">
          <h1 className="text-[34px] leading-[1.15] font-semibold">One place to see which servers are up, and what is breaking.</h1>
          <p className="mt-4 text-[15px] text-muted">
            Projects, servers, applications, alerts and incidents for your teams, with monitoring history you can trust at a glance.
          </p>
        </div>
        <p className="text-[13px] text-muted">Academic project: NestJS, Next.js, PostgreSQL. Monitoring data is simulated.</p>
      </section>
      <section className="flex items-center justify-center px-6 py-12">
        <Suspense>
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
