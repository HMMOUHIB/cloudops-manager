'use client';

import { useEffect, useRef, useState } from 'react';

/** Loads three.js only on the pages that show a scene, and only when the browser can draw it. */
function useScene(create: (canvas: HTMLCanvasElement) => Promise<() => void>) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    if (ref.current)
      create(ref.current)
        .then((s) => {
          if (gone) return s();
          stop = s;
          setReady(true);
        })
        .catch(() => undefined); // no WebGL: the page keeps its plain HTML title
    return () => {
      gone = true;
      stop?.();
    };
    // the scenes are created once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return { ref, ready };
}

/** The generated family name only: loading the whole stack rejects on machines without the metric fallback (Arial). */
const titleFont = () => getComputedStyle(document.documentElement).getPropertyValue('--font-title').split(',')[0].trim() || 'sans-serif';

/** Landing hero: hardware falling in front of and behind the title. */
export function FallingHero({ lines }: { lines: [string, string] }) {
  const { ref, ready } = useScene(async (canvas) => {
    const family = titleFont();
    const [{ createFallingScene }, { runScene }] = await Promise.all([import('@/three/falling-scene'), import('@/three/run-scene'), document.fonts.load(`italic 900 100px ${family}`).catch(() => undefined)]);
    return runScene(canvas, createFallingScene(canvas, lines, family));
  });
  return (
    <>
      <h1
        className={`absolute inset-x-0 top-[42%] -translate-y-1/2 text-center font-display text-[clamp(72px,17vw,300px)] leading-[0.8] font-black uppercase transition-opacity ${ready ? 'opacity-0' : ''}`}
      >
        {lines[0]} <span className="block text-brand">{lines[1]}</span>
      </h1>
      <canvas ref={ref} aria-hidden className={`absolute inset-0 size-full transition-opacity duration-500 ${ready ? '' : 'opacity-0'}`} />
    </>
  );
}

/** Sign-in and sign-up: an object bursting out of a crimson trail. */
export function LaunchArt({ model }: { model: 'key' | 'rocket' }) {
  const { ref, ready } = useScene(async (canvas) => {
    const [{ createLaunchScene }, { runScene }] = await Promise.all([import('@/three/launch-scene'), import('@/three/run-scene')]);
    return runScene(canvas, createLaunchScene(canvas, model));
  });
  return <canvas ref={ref} aria-hidden className={`absolute inset-0 size-full transition-opacity duration-500 ${ready ? '' : 'opacity-0'}`} />;
}
