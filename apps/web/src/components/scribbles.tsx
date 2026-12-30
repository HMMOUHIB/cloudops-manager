const SETS = {
  // corners and edges only: the middle of the picture belongs to the title or the form
  launch: ['M 330 -40 L 455 92 L 520 -30 L 640 70 L 700 -40', 'M 1640 60 L 1330 270 L 1560 190 L 1420 400 L 1660 260', 'M 1020 960 L 1190 800 L 1130 950 L 1640 560'],
  fall: ['M 120 -40 L 40 130 L 150 150 L 10 330 L 70 420 L -60 560', 'M 1660 420 L 1530 560 L 1600 640 L 1480 760 L 1590 800 L 1450 960'],
} as const;

/** Thick marker strokes that draw themselves, stay, and are wiped away, on the 8 second loop of the 3D scenes. */
export function Scribbles({ set, className = '' }: { set: keyof typeof SETS; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className={`pointer-events-none absolute inset-0 size-full ${className}`}>
      <filter id={`rough-${set}`} x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" />
        <feDisplacementMap in="SourceGraphic" scale="16" />
      </filter>
      <g fill="none" stroke="var(--brand)" strokeWidth="58" strokeLinecap="round" strokeLinejoin="round" filter={`url(#rough-${set})`}>
        {SETS[set].map((d, i) => (
          <path key={d} d={d} pathLength={1} className="scribble" style={{ animationDelay: `${i * 0.45}s` }} />
        ))}
      </g>
    </svg>
  );
}
