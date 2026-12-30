'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type MouseEvent, Suspense, useEffect, useRef, useState } from 'react';
import { LoginForm } from '@/app/(auth)/login/login-form';
import { SignupForm } from '@/app/(auth)/signup/signup-form';
import { LogoMark } from '@/components/logo';
import { ThemeToggle } from '@/components/theme-toggle';
import { WakeApi } from '@/components/wake-api';
import { AuthStage } from './auth-stage';
import type { Scene } from './choreography';

const TEXT = {
  login: { title: 'Sign in', ask: 'No account yet?', link: 'Create one', to: 'signup' },
  signup: { title: 'Sign up', ask: 'Already have an account?', link: 'Sign in', to: 'login' },
} as const;

const FADE = 230; // ms, same as .auth-panel in globals.css

/** Sign-in and sign-up side by side with the picture. The picture and the form change together, the frame stays. */
export function AuthShell() {
  const path: Scene = usePathname() === '/signup' ? 'signup' : 'login';
  const router = useRouter();
  const [scene, setScene] = useState<Scene>(path); // what the page is going to
  const [form, setForm] = useState<Scene>(path); // what the panel shows: changes once the old form has faded
  const [seen, setSeen] = useState(path);
  const title = useRef<HTMLHeadingElement>(null);

  // back and forward buttons
  if (seen !== path) {
    setSeen(path);
    setScene(path);
  }

  useEffect(() => {
    if (form === scene) return;
    const timer = setTimeout(() => {
      setForm(scene);
      title.current?.focus({ preventScroll: true });
    }, FADE);
    return () => clearTimeout(timer);
  }, [form, scene]);

  const t = TEXT[form];
  const go = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setScene(t.to); // the picture starts at once; the address follows when the server has answered
    router.push(`/${t.to}`, { scroll: false });
  };

  return (
    <main className="min-h-screen bg-canvas text-fg lg:grid lg:grid-cols-[57%_minmax(0,1fr)]">
      <WakeApi />
      <div className="auth-picture relative h-[min(92vw,42vh)] overflow-hidden lg:sticky lg:top-0 lg:h-screen">
        <AuthStage scene={scene} />
      </div>

      <section className="relative flex min-h-[58vh] flex-col items-center auth-side px-5 pt-8 pb-10 sm:px-10 lg:min-h-screen lg:pt-[clamp(28px,10.5vh,110px)]">
        <div className="absolute top-5 right-5">
          <ThemeToggle />
        </div>
        <Link href="/welcome" className="inline-flex items-center gap-2.5 font-display text-[24px] leading-none font-extrabold uppercase italic">
          <LogoMark className="size-9" />
          CloudOps Manager
        </Link>
        <div data-state={form === scene ? 'in' : 'out'} className="auth-panel mt-7 w-full max-w-[430px]">
          <h1 ref={title} tabIndex={-1} className="text-center font-display text-[64px] leading-none font-black uppercase italic outline-none">
            {t.title}
          </h1>
          <div className="cut mt-6 border border-line auth-card p-6 shadow-[0_30px_60px_-30px_rgba(60,0,18,.5)] sm:p-7">{form === 'login' ? <Suspense><LoginForm /></Suspense> : <SignupForm />}</div>
          <p className="mt-6 text-center text-muted">
            {t.ask}{' '}
            <Link href={`/${t.to}`} onClick={go} className="font-semibold text-fg underline decoration-brand decoration-2 underline-offset-4">
              {t.link}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
