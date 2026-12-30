/** The mark: a cut-corner tile holding a rising signal. */
export function LogoMark({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M9 1h22v22l-8 8H1V9z" fill="#e00038" />
      <path d="M5.5 19.5h5l3-9 5 13 3.2-8h4.8" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinejoin="bevel" />
    </svg>
  );
}
