import Link from 'next/link';
import type { ReactNode } from 'react';
import { LogoMark } from './logo';
import { LaunchArt } from './scenes';
import { Scribbles } from './scribbles';
import { ThemeToggle } from './theme-toggle';
import { WakeApi } from './wake-api';

/** Frame of the sign-in and sign-up pages: the launch scene fills the page, the form sits on the right. */
export function AuthPage({ model, title, children, aside }: { model: 'key' | 'rocket'; title: [string, string]; children: ReactNode; aside: { text: string; href: string; link: string } }) {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-canvas text-fg lg:grid lg:grid-cols-[minmax(0,1fr)_500px]">
      <WakeApi />
      <div aria-hidden className="absolute inset-0 -z-20 halo" />
      <Scribbles set="launch" className="-z-10 max-lg:h-[56vh] max-lg:[mask-image:linear-gradient(#000_72%,transparent)]" />
      <div className="absolute inset-x-0 top-0 -z-10 h-[56vh] max-lg:[mask-image:linear-gradient(#000_72%,transparent)] lg:inset-y-0 lg:right-[440px] lg:h-full">
        <LaunchArt model={model} />
      </div>

      <div className="absolute top-5 right-5 z-10 sm:right-8">
        <ThemeToggle />
      </div>
      <div className="px-6 pt-6 sm:px-10 lg:pt-8">
        <Link href="/welcome" className="inline-flex items-center gap-2.5 font-display text-[24px] leading-none font-extrabold uppercase italic">
          <LogoMark className="size-9" />
          CloudOps Manager
        </Link>
      </div>

      <section className="flex flex-col justify-center px-6 pt-[34vh] pb-10 sm:px-10 lg:min-h-screen lg:py-10 lg:pr-14 lg:pl-0">
        <h1 className="font-display text-[clamp(76px,9vw,128px)] leading-[0.8] font-black uppercase italic ">
          {title[0]}
          <span className="block pl-[0.18em]">{title[1]}</span>
        </h1>
        <div className="cut mt-8 border border-line bg-canvas/90 p-6">{children}</div>
        <p className="mt-5 text-muted">
          {aside.text}{' '}
          <Link href={aside.href} className="font-semibold text-fg underline decoration-brand decoration-2 underline-offset-4">
            {aside.link}
          </Link>
        </p>
      </section>
    </main>
  );
}
