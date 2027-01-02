'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@/components/logo';
import { AuthForm } from './auth-form';
import { AuthStage } from './auth-stage';
import type { Scene } from './choreography';

const TEXT = {
  login: { title: 'Sign in', action: 'login', ask: 'No account yet?', link: 'Create one', to: '/signup' },
  signup: { title: 'Sign up', action: 'register', ask: 'Already have an account?', link: 'Sign in', to: '/login' },
} as const;

const FADE = 230; // ms, same as .auth-panel in globals.css

// Both pages share this frame, so going from one to the other animates the picture.
export function AuthShell() {
  const scene: Scene = usePathname() === '/signup' ? 'signup' : 'login';
  const [shown, setShown] = useState(scene); // the form changes once the old one has faded

  useEffect(() => {
    const timer = setTimeout(() => setShown(scene), FADE);
    return () => clearTimeout(timer);
  }, [scene]);

  const text = TEXT[shown];

  return (
    <main className="min-h-dvh lg:grid lg:grid-cols-[57%_minmax(0,1fr)]">
      <div className="auth-picture relative h-[min(92vw,42vh)] overflow-hidden lg:h-dvh">
        <AuthStage scene={scene} />
      </div>

      <section className="flex flex-col items-center justify-center bg-surface px-5 py-10 sm:px-10">
        <Link href="/" className="subtitle inline-flex items-center gap-3">
          <Logo className="size-14" /> CloudOps Manager
        </Link>
        <div data-state={shown === scene ? 'in' : 'out'} className="auth-panel mt-8 w-full max-w-md">
          <h1 className="text-center font-display text-6xl leading-none font-extrabold italic">{text.title}</h1>
          <div className="cut mt-6 border border-line bg-canvas p-6">
            <AuthForm key={shown} action={text.action} button={text.title} />
          </div>
          <p className="mt-6 text-center text-muted">
            {text.ask}{' '}
            <Link href={text.to} className="font-semibold text-fg underline decoration-brand decoration-2 underline-offset-4">
              {text.link}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
