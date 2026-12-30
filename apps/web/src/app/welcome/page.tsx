import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { Art, type ArtName } from '@/components/art';
import { LogoMark } from '@/components/logo';
import { FallingHero } from '@/components/scenes';
import { Scribbles } from '@/components/scribbles';
import { ThemeToggle } from '@/components/theme-toggle';
import { WakeApi } from '@/components/wake-api';
import { buttonClass } from '@/components/ui/button';
import { TOKEN_COOKIE } from '@/lib/env';

export const metadata: Metadata = { title: { absolute: 'CloudOps Manager' } };

const heading = 'font-display text-[clamp(52px,7.4vw,112px)] leading-[0.82] font-black uppercase italic';

const CHAIN: { art: ArtName; title: string; text: string }[] = [
  { art: 'pulse', title: 'A reading comes in', text: 'CPU, memory, storage, response time and reachability, sampled for every server you register.' },
  { art: 'bell', title: 'A rule trips', text: 'You set the threshold. Each rule raises one alert per server, and closes it by itself when the server recovers.' },
  { art: 'siren', title: 'An incident opens', text: 'A critical alert opens an incident with its own timeline, or joins the one your team is already working on.' },
];

const ROLES: { art: ArtName; name: string; can: string[] }[] = [
  { art: 'shield', name: 'Admin', can: ['Creates users, teams and projects', 'Decides who sees what', 'Sees every project'] },
  { art: 'server', name: 'DevOps', can: ['Registers servers and applications', 'Writes alert rules', 'Handles alerts and incidents'] },
  { art: 'user', name: 'Viewer', can: ['Follows dashboards and history', 'Reads incidents and their timeline', 'Changes nothing'] },
];

export default async function WelcomePage() {
  const signedIn = (await cookies()).has(TOKEN_COOKIE);
  const main = signedIn ? { href: '/', label: 'Open the dashboard' } : { href: '/signup', label: 'Create an account' };
  return (
    <div className="bg-canvas">
      <WakeApi />
      <section className="relative isolate h-[100svh] min-h-[620px] overflow-hidden bg-canvas text-fg">
        <div aria-hidden className="absolute inset-0 -z-20 halo" />
        <Scribbles set="fall" className="-z-10" />
        <FallingHero lines={['CloudOps', 'Manager']} />
        <header className="relative flex items-center justify-between gap-4 px-5 py-6 sm:px-10">
          <LogoMark className="size-10" />
          <nav aria-label="Account" className="flex items-center gap-2">
            <ThemeToggle />
            {!signedIn && (
              <Link href="/login" className={`${buttonClass('secondary')} bg-canvas/80`}>
                Sign in
              </Link>
            )}
            <Link href={main.href} className={buttonClass('primary')}>
              {main.label}
            </Link>
          </nav>
        </header>
        <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-canvas via-canvas/85 to-transparent px-6 pt-20 pb-9 text-center text-[17px] sm:text-[20px]">
          Every server, application and incident of your team, on one screen.
        </p>
      </section>

      <main>
        <section data-theme="light" className="paper relative overflow-hidden px-5 py-20 text-fg sm:px-10 lg:py-28">
          <div className="mx-auto max-w-[1320px]">
            <h2 className={`${heading} max-w-[18ch]`}>From a bad reading to a fix</h2>
            <ol className="mt-14 grid gap-5 lg:grid-cols-3 lg:gap-0">
              {CHAIN.map((step, i) => (
                <li
                  key={step.title}
                  className={`cut relative p-7 pt-32 sm:p-9 sm:pt-40 ${i === 1 ? 'z-10 bg-surface shadow-[0_30px_60px_-20px_rgba(60,0,18,.45)] lg:-my-5 lg:rotate-[-1.5deg] lg:py-14 lg:pt-44' : 'bg-gradient-to-br from-[#e00038] to-[#7c0523] text-white'}`}
                >
                  <Art name={step.art} className="absolute -top-8 right-4 size-44 drop-shadow-[0_18px_18px_rgba(30,0,8,.4)] sm:size-52" />
                  <h3 className="font-display text-[40px] leading-[0.9] font-extrabold uppercase italic">{step.title}</h3>
                  <p className={`mt-3 max-w-[36ch] text-[16px] ${i === 1 ? 'text-muted' : 'text-white/90'}`}>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="flare relative overflow-hidden px-5 py-20 text-fg sm:px-10 lg:py-28">
          <div className="mx-auto max-w-[1320px]">
            <h2 className={`${heading} max-w-[12ch]`}>See the whole fleet at once</h2>
            <p className="mt-5 max-w-[46ch] text-[17px] text-fg/85">Each server stands in the rack and lights up when it needs you. This is the real dashboard, with demo data.</p>
            {(['dark', 'light'] as const).map((theme) => (
              <img
                key={theme}
                src={`/art/dashboard-${theme}.webp`}
                alt="The CloudOps Manager dashboard: a rack of nine servers, one of them offline and lit red"
                width={1440}
                height={900}
                loading="lazy"
                className={`only-${theme} cut mt-12 w-full border border-white/25 shadow-[0_50px_90px_-30px_rgba(40,0,12,.7)]`}
              />
            ))}
          </div>
        </section>

        <section className="bg-canvas px-5 py-20 text-fg sm:px-10 lg:py-28">
          <div className="mx-auto max-w-[1320px]">
            <h2 className={heading}>Three roles, clear limits</h2>
            <div className="mt-12 grid gap-px border-y border-line bg-line md:grid-cols-3">
              {ROLES.map((r) => (
                <div key={r.name} className="bg-canvas py-8 md:px-8 md:first:pl-0">
                  <div className="flex items-center gap-4">
                    <Art name={r.art} className="size-20" />
                    <h3 className="font-display text-[44px] leading-none font-extrabold uppercase italic">{r.name}</h3>
                  </div>
                  <ul className="mt-5 grid gap-2 text-[16px] text-muted">
                    {r.can.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="relative isolate overflow-hidden bg-canvas px-5 pt-16 pb-10 text-fg sm:px-10">
        <div className="mx-auto max-w-[1320px]">
          <Link href={main.href} className={`${buttonClass('primary')} !h-14 !px-8 !text-[18px]`}>
            {main.label}
          </Link>
          <p className="mt-14 max-w-[60ch] text-[13px] text-muted">
            Academic project by Mouhib Hamzaoui, built with NestJS, Next.js and PostgreSQL. Monitoring data is simulated: no real machine is measured.
          </p>
        </div>
      </footer>
    </div>
  );
}
