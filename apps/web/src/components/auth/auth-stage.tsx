'use client';

import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import { Art } from '@/components/art';
import { enter, HANDOVER, leave, play, type Role, type Scene } from './choreography';

/** An object of the picture. Position and size are hundredths of the square stage; z orders it against the machine (z 3). */
interface PieceProps {
  scene: Scene;
  role?: Role;
  x: number;
  y: number;
  w: number;
  h?: number;
  z?: number;
  order?: number;
  /** middle of the object, when it is not the middle of its box (the cable swings around the cloud) */
  pivot?: [number, number];
  still?: boolean;
  children: ReactNode;
}

const MIDDLE: Record<Scene, [number, number]> = { login: [50, 48], signup: [50, 40] };

function Piece({ scene, role = 'orbit', x, y, w, h = w, z = 4, order = 0, pivot, still, children }: PieceProps) {
  const [px, py] = pivot ?? [w / 2, h / 2];
  const [mx, my] = MIDDLE[scene];
  return (
    <div
      data-scene={scene}
      data-role={role}
      data-x={x + px - mx}
      data-y={y + py - my}
      data-order={order}
      className="absolute will-change-transform"
      style={{ left: `${x}cqw`, top: `${y}cqw`, width: `${w}cqw`, height: `${h}cqw`, zIndex: z, transformOrigin: `${px}cqw ${py}cqw` }}
    >
      <div className={`size-full ${still ? '' : 'drift'}`} style={{ '--drift': `${-order * 1.3}s` } as CSSProperties}>
        {children}
      </div>
    </div>
  );
}

const Device = ({ name }: { name: 'laptop' | 'monitor' }) =>
  (['dark', 'light'] as const).map((theme) => (
    <img key={theme} src={`/art/${name}-${theme}.webp`} alt="" loading="lazy" draggable={false} className={`only-${theme} absolute inset-0 size-full select-none`} />
  ));

const Shadow = ({ scene, className }: { scene: Scene; className: string }) => (
  <div data-scene={scene} data-role="shadow" data-x="0" data-y="0" className={`stage-shadow absolute ${className}`} />
);

const Card = ({ className = '', children }: { className?: string; children: ReactNode }) => (
  <div className={`stage-card size-full text-[1.5cqw] leading-tight ${className}`}>{children}</div>
);

/** Circle with its crimson double, printed out of register. */
const Ring = ({ children }: { children?: ReactNode }) => (
  <div className="relative size-full">
    <div className="absolute inset-0 translate-x-[7%] translate-y-[3%] rounded-full bg-brand" />
    <div className="absolute inset-0 rounded-full border-[0.36cqw] border-fg stage-disc" />
    {children}
  </div>
);

/** Health check: a bold tick over a crimson slice. */
const Check = () => (
  <svg viewBox="0 0 100 100" className="size-full">
    <circle cx="50" cy="50" r="48" className="stage-disc stroke-fg" strokeWidth="2.4" />
    <path d="M50 50 61 11A41 41 0 1 0 39 89z" className="fill-brand" />
    <path d="M30 52 44 66 72 35" fill="none" className="stroke-fg" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Line drawings in two tones: the shape in the text colour over a crimson one, out of register. */
const Line = ({ under, over }: { under: string; over: string }) => (
  <svg viewBox="0 0 48 48" className="size-full" fill="none" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
    <path d={under} className="stroke-brand" />
    <path d={over} className="stroke-fg" />
  </svg>
);
const CUBE = { under: 'M12 6h32v32H12z', over: 'M22 12 36 19v16l-14 7L8 35V19zM8 19l14 7 14-7M22 26v16' };
const BRANCH = { under: 'M6 6h36v36H6z', over: 'M16 17v14M16 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM16 39a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM32 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM32 17v2c0 6-16 4-16 12' };
const SIGNAL = { under: 'M10 44a14 14 0 0 1 28 0M17 44a7 7 0 0 1 14 0', over: 'M14 30a8.5 8.5 0 0 1-1.500-16.8A12 12 0 0 1 35.5 12 9 9 0 0 1 35 30' };

/** Laptop, cloud and the things a team runs on it. */
const LOGIN = (
  <>
    <Piece scene="login" x={11.5} y={8} w={18.5} h={21} z={2} order={3}>
      <Card className="flex flex-col items-center px-[1.2cqw] pt-[1cqw] text-center">
        <Art name="shield" className="size-[8.6cqw]" />
        <p className="mt-[0.6cqw] text-[1.7cqw] font-semibold">Incident resolved</p>
        <p className="mt-[0.4cqw] text-[1.25cqw] text-muted">ecom-web-02 is back</p>
        <p className="mt-auto mb-[1.3cqw] bg-accent-solid px-[1.5cqw] py-[0.6cqw] text-[1.25cqw] font-semibold text-accent-fg">Closed in 4 min</p>
      </Card>
    </Piece>
    <Piece scene="login" x={41.5} y={11} w={5.4} z={2} order={5}>
      <Line {...BRANCH} />
    </Piece>
    <Piece scene="login" role="swing" x={62.4} y={20.7} w={36} h={50} z={2} pivot={[16, 4]} still>
      <img src="/art/uplink.webp" alt="" draggable={false} className="size-full select-none" />
    </Piece>
    <Piece scene="login" role="hero" x={26} y={22.5} w={48} h={50.8} z={3} still>
      <Shadow scene="login" className="inset-x-[-4%] top-[70%] h-[48%]" />
      <Device name="laptop" />
    </Piece>
    <Piece scene="login" role="swing" x={67} y={12.8} w={23.8} z={5} still>
      <Ring>
        <Art name="cloud" className="absolute top-[4%] left-[-7%] size-[110%] max-w-none drop-shadow-[0_1.2cqw_1.4cqw_rgba(30,0,8,.45)]" />
      </Ring>
    </Piece>
    <Piece scene="login" x={9} y={38.5} w={29} h={8.4} z={6} order={2}>
      <Card className="flex items-center gap-[0.8cqw] px-[1cqw]">
        <Art name="server" className="size-[6cqw]" />
        <p className="text-[1.7cqw] font-semibold">ecom-web-01</p>
        <p className="ml-auto flex items-center gap-[0.6cqw] pr-[0.6cqw] text-[1.35cqw] text-muted">
          <i className="live-dot size-[1cqw] rounded-full bg-ok" />
          Online
        </p>
      </Card>
    </Piece>
    <Piece scene="login" x={6} y={54} w={15} z={4} order={4}>
      <Art name="container" className="size-full drop-shadow-[0_1.2cqw_1.2cqw_rgba(30,0,8,.35)]" />
    </Piece>
    <Piece scene="login" x={85} y={66} w={9.2} z={4} order={4}>
      <Line {...SIGNAL} />
    </Piece>
    <Piece scene="login" x={18} y={74} w={15.5} z={6} order={1}>
      <Check />
    </Piece>
    <Piece scene="login" x={55.5} y={78} w={32.5} h={9.4} z={6} order={0}>
      <Card className="flex items-center gap-[0.8cqw] px-[1cqw]">
        <Art name="database" className="size-[6.8cqw]" />
        <p className="text-[1.7cqw] font-semibold">ecom-db-01</p>
        <p className="mr-[1cqw] ml-auto text-[1.2cqw] text-muted">
          CPU <b className="block text-[1.5cqw] text-fg">42%</b>
        </p>
        <p className="pr-[0.8cqw] text-[1.2cqw] text-muted">
          Memory <b className="block text-[1.5cqw] text-fg">61%</b>
        </p>
      </Card>
    </Piece>
  </>
);

/** Monitor on the fleet, with an environment, a reading and hardware around it. */
const SIGNUP = (
  <>
    <Piece scene="signup" x={34} y={9} w={11} z={2} order={0}>
      <Check />
    </Piece>
    <Piece scene="signup" x={8.5} y={17} w={12} z={2} order={1}>
      <Art name="chip" className="size-full rotate-[-14deg] drop-shadow-[0_1cqw_1cqw_rgba(30,0,8,.35)]" />
    </Piece>
    <Piece scene="signup" x={10.5} y={45} w={16} z={2} order={5}>
      <Ring>
        <Art name="server" className="absolute top-[-2%] left-[-4%] size-[104%] max-w-none drop-shadow-[0_1cqw_1.2cqw_rgba(30,0,8,.4)]" />
      </Ring>
    </Piece>
    <Piece scene="signup" x={82} y={16} w={13} z={2} order={2}>
      <Art name="database" className="size-full rotate-[8deg] drop-shadow-[0_1cqw_1cqw_rgba(30,0,8,.35)]" />
    </Piece>
    <Piece scene="signup" x={84} y={52} w={6} z={2} order={6}>
      <Line {...CUBE} />
    </Piece>
    <Piece scene="signup" role="hero" x={20.5} y={17} w={59} h={49.8} z={3} still>
      <Shadow scene="signup" className="inset-x-[-2%] top-[64%] h-[50%]" />
      <Device name="monitor" />
    </Piece>
    <Piece scene="signup" x={12.5} y={32.5} w={19.5} h={7.8} z={5} order={3}>
      <Card className="flex items-center gap-[0.7cqw] px-[0.9cqw]">
        <Art name="layers" className="size-[5.6cqw]" />
        <p className="text-[1.7cqw] font-semibold">Production</p>
      </Card>
    </Piece>
    <Piece scene="signup" x={71.5} y={31} w={17} h={15} z={5} order={4}>
      <Card className="flex flex-col px-[1.4cqw] py-[1.2cqw]">
        <p className="text-[1.25cqw] text-muted">Response time</p>
        <p className="text-[2.3cqw] font-semibold">128 ms</p>
        <svg viewBox="0 0 100 36" className="mt-auto w-full" fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d="M1 27 14 22 26 25 38 12 50 18 62 8 74 15 86 5 99 11V36H1z" className="fill-brand/15" />
          <path d="M1 27 14 22 26 25 38 12 50 18 62 8 74 15 86 5 99 11" className="stroke-brand" strokeWidth="2.6" />
        </svg>
      </Card>
    </Piece>
    <div data-scene="signup" data-role="caption" data-x="0" data-y="0" className="absolute inset-x-[14%] top-[72.5cqw] text-center max-lg:top-[74cqw]">
      <p className="font-display text-[5.2cqw] leading-none max-lg:text-[7cqw] font-extrabold uppercase italic">Watch, alert, resolve</p>
      <p className="mt-[1.6cqw] text-[1.85cqw] text-balance text-muted max-lg:hidden">CloudOps Manager keeps every server, application and incident of your team on one screen.</p>
    </div>
  </>
);

/** The picture beside the forms. Decorative: the forms and their titles carry the meaning. */
export function AuthStage({ scene }: { scene: Scene }) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef<Scene>(null);

  useEffect(() => {
    const stage = ref.current;
    if (!stage || shown.current === scene || !stage.animate) return;
    const previous = shown.current;
    shown.current = scene;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const run = () => {
      stage.dataset.ready = '';
      for (const el of stage.querySelectorAll<HTMLElement>('[data-role]')) {
        const own = el.dataset.scene === scene;
        if (!own && el.dataset.scene !== previous) {
          el.style.visibility = 'hidden';
          continue;
        }
        const move = (own ? enter : leave)(el.dataset.scene as Scene, el.dataset.role as Role, Number(el.dataset.x), Number(el.dataset.y), Number(el.dataset.order ?? 0));
        el.style.visibility = 'visible';
        const animation = play(el, move, own && previous ? HANDOVER[scene] : 0);
        if (reduced) animation.finish();
      }
    };
    if (previous) return run();
    // first visit: wait for the pictures, or the machine would arrive as an empty box; never longer than 2.5 s
    let gone = false;
    const pictures = [...stage.querySelectorAll<HTMLImageElement>(`[data-scene="${scene}"] img`)].filter((i) => i.offsetParent !== null);
    void Promise.race([Promise.allSettled(pictures.map((i) => i.decode())), new Promise((r) => setTimeout(r, 2500))]).then(() => {
      if (!gone) run();
    });
    return () => {
      gone = true;
      if (stage.dataset.ready === undefined) shown.current = null;
    };
  }, [scene]);

  return (
    <div ref={ref} aria-hidden className="auth-stage pointer-events-none">
      {LOGIN}
      {SIGNUP}
    </div>
  );
}
