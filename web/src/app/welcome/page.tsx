import Link from 'next/link';
import { Art, type ArtName } from '@/components/art';
import { FallingHero } from '@/components/falling-hero';
import { Logo } from '@/components/logo';
import { Scribbles } from '@/components/scribbles';

const HEADING = 'font-display text-[clamp(3.25rem,7.4vw,7rem)] leading-[0.85] font-black uppercase italic';
const SECTION = 'px-5 py-20 sm:px-10 lg:py-28';

const CHAIN: { art: ArtName; title: string; text: string }[] = [
  {
    art: 'pulse',
    title: 'A reading comes in',
    text: 'CPU, memory and availability are sampled every 30 seconds for each server you register.',
  },
  {
    art: 'bell',
    title: 'A rule trips',
    text: 'You set the limit. A rule raises one alert per server, and closes it by itself when the server recovers.',
  },
  {
    art: 'siren',
    title: 'An incident opens',
    text: 'A critical alert opens an incident, or joins the one your team is already working on.',
  },
];

const ROLES: { art: ArtName; name: string; can: string[] }[] = [
  { art: 'shield', name: 'Admin', can: ['Manages users, teams and projects', 'Assigns projects to teams'] },
  { art: 'server', name: 'DevOps', can: ['Registers servers and applications', 'Writes alert rules', 'Handles incidents'] },
  { art: 'user', name: 'Viewer', can: ['Follows the dashboard and the history', 'Changes nothing'] },
];

export default function WelcomePage() {
  return (
    <>
      <section className="relative isolate h-svh min-h-[38rem] overflow-hidden">
        <div aria-hidden className="halo absolute inset-0 -z-20" />
        <Scribbles set="fall" className="-z-10" />
        <FallingHero lines={['CloudOps', 'Manager']} />
        <header className="relative flex items-center justify-between gap-4 px-5 py-6 sm:px-10">
          <Logo className="size-14" />
          <nav aria-label="Account" className="flex gap-2">
            <Link href="/login" className="button bg-canvas">
              Sign in
            </Link>
            <Link href="/signup" className="button button-main cut">
              Create an account
            </Link>
          </nav>
        </header>
        <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-canvas to-transparent px-6 pt-20 pb-9 text-center text-lg">
          Every server, application and incident of your team, on one screen.
        </p>
      </section>

      <main>
        <section data-theme="light" className={`bg-canvas text-fg ${SECTION}`}>
          <div className="mx-auto max-w-7xl">
            <h2 className={`${HEADING} max-w-[18ch]`}>From a bad reading to a fix</h2>
            <ol className="mt-16 grid gap-10 lg:grid-cols-3 lg:gap-0">
              {CHAIN.map((step, index) => (
                <li
                  key={step.title}
                  className={`cut relative p-8 pt-40 ${
                    index === 1 ? 'z-10 bg-surface lg:-my-5 lg:-rotate-2 lg:pt-44' : 'bg-gradient-to-br from-brand to-[#7c0523] text-white'
                  }`}
                >
                  <Art name={step.art} className="absolute -top-8 right-4 size-48" />
                  <h3 className="font-display text-4xl leading-none font-extrabold uppercase italic">{step.title}</h3>
                  <p className="mt-3 max-w-[36ch]">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={`flare ${SECTION}`}>
          <div className="mx-auto max-w-7xl">
            <h2 className={`${HEADING} max-w-[12ch]`}>See every server at once</h2>
            <p className="mt-5 max-w-[46ch] text-lg">The real dashboard, with demo data.</p>
            <img
              src="/art/dashboard.webp"
              alt="The CloudOps Manager dashboard: counters, servers by status and latest alerts"
              width={1280}
              height={800}
              loading="lazy"
              className="cut mt-12 w-full border border-line"
            />
          </div>
        </section>

        <section className={SECTION}>
          <div className="mx-auto max-w-7xl">
            <h2 className={HEADING}>Three roles, clear limits</h2>
            <div className="mt-12 grid gap-10 md:grid-cols-3">
              {ROLES.map((role) => (
                <div key={role.name}>
                  <div className="flex items-center gap-4">
                    <Art name={role.art} className="size-20" />
                    <h3 className="title uppercase">{role.name}</h3>
                  </div>
                  <ul className="mt-5 space-y-2 text-muted">
                    {role.can.map((action) => (
                      <li key={action}>{action}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="px-5 pb-10 sm:px-10">
        <p className="mx-auto max-w-7xl border-t border-line pt-6 text-sm text-muted">
          Academic project by Mouhib Hamzaoui, built with NestJS, Next.js and PostgreSQL. Monitoring data is simulated: no
          real machine is measured.
        </p>
      </footer>
    </>
  );
}
