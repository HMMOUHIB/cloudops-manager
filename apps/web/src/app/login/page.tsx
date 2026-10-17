import type { Metadata } from 'next';
import { AppWindow, BellRing, Boxes, Server, Siren } from 'lucide-react';
import { Suspense } from 'react';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Sign in' };

const TILES = [
  { icon: Server, bg: 'var(--tile-orange)', label: 'Servers', className: 'col-span-2 h-40 text-white' },
  { icon: BellRing, bg: 'var(--tile-violet)', label: 'Alerts', className: 'h-40 text-white' },
  { icon: Siren, bg: 'var(--tile-blue)', label: 'Incidents', className: 'h-32 text-white' },
  { icon: AppWindow, bg: 'var(--tile-amber)', label: 'Applications', className: 'col-span-2 h-32 text-[#2b1d00]' },
];

export default function LoginPage() {
  return (
    <main className="min-h-screen p-0 lg:p-5">
      <div className="grid min-h-screen bg-canvas lg:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[1.1fr_1fr] lg:overflow-hidden lg:rounded-[32px] lg:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.55)]">
        <section className="hidden flex-col justify-between bg-rail p-12 lg:flex">
          <p className="flex items-center gap-2.5 text-[17px] font-extrabold">
            <Boxes className="size-7 text-accent" aria-hidden />
            CloudOps Manager
          </p>
          <div>
            <div className="mb-10 grid max-w-md grid-cols-3 gap-4" aria-hidden>
              {TILES.map((t) => (
                <div key={t.label} className={`relative isolate overflow-hidden rounded-3xl p-4 ${t.className}`} style={{ background: t.bg }}>
                  <span className="absolute -right-5 -bottom-8 -z-10 size-28 rotate-12 rounded-[26px] bg-white/15" />
                  <t.icon strokeWidth={1.4} className="absolute -top-1 right-1 size-20 rotate-12 drop-shadow-lg" />
                  <span className="absolute bottom-3 left-4 text-[15px] font-extrabold">{t.label}</span>
                </div>
              ))}
            </div>
            <h1 className="max-w-md text-[34px] leading-[1.15] font-extrabold tracking-tight">One place to see which servers are up, and what is breaking.</h1>
            <p className="mt-4 max-w-md text-[15px] text-muted">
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
      </div>
    </main>
  );
}
