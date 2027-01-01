const CLOUD = 'M21 34.5H7.6a4.8 4.8 0 0 1 0-9.6h5.1a8.3 8.3 0 0 1 13.4-9.3A15.6 15.6 0 1 1 50.6 23.7a5.9 5.9 0 1 1 5.6 10.8H42.5';
const BOLT = 'M29.5 29 23 38.3l6.2-1L23.3 47.3l6-1.6L24 58.5 36 43.5h-4.2L38.3 35.5l-5.6.8L38.5 28';

/** The mark: a neon cloud and the crimson lightning under it, which strikes every few seconds (see .bolt in globals.css). */
export function LogoMark({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="-1 1 66 62" className={`neon shrink-0 ${className}`} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={CLOUD} className="neon-cloud" strokeWidth="3.4" />
      {/* the flash on the underside of the cloud */}
      <path d={CLOUD} pathLength={100} className="neon-flash" strokeWidth="3.4" />
      <g className="bolt">
        <path d={BOLT} pathLength={100} className="bolt-tube" strokeWidth="3.6" />
        <path d={BOLT} pathLength={100} className="bolt-core" strokeWidth="1.2" />
      </g>
    </svg>
  );
}
