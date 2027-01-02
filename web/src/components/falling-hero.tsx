'use client';

import { useEffect, useRef, useState } from 'react';

const FONT = '"Barlow Condensed"';

// Hardware falling in front of and behind the title. three.js is loaded only here.
export function FallingHero({ lines }: { lines: [string, string] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [first, second] = lines;

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;

    async function start() {
      const [{ createFallingScene }, { runScene }] = await Promise.all([
        import('@/three/falling-scene'),
        import('@/three/run-scene'),
        document.fonts.load(`italic 900 100px ${FONT}`),
      ]);
      if (gone || !canvas.current) return;
      stop = runScene(canvas.current, createFallingScene(canvas.current, [first, second], FONT));
      setReady(true);
    }

    // No WebGL: the page keeps its plain HTML title.
    start().catch(() => undefined);
    return () => {
      gone = true;
      stop?.();
    };
  }, [first, second]);

  return (
    <>
      <h1
        className={`absolute inset-x-0 top-[42%] -translate-y-1/2 text-center font-display text-[clamp(4.5rem,17vw,18rem)] leading-[0.8] font-black uppercase italic transition-opacity ${ready ? 'opacity-0' : ''}`}
      >
        {first} <span className="block text-brand">{second}</span>
      </h1>
      <canvas
        ref={canvas}
        aria-hidden
        className={`absolute inset-0 size-full transition-opacity duration-500 ${ready ? '' : 'opacity-0'}`}
      />
    </>
  );
}
