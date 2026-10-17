import { humanize } from '@/lib/format';

type Tone = 'ok' | 'warn' | 'crit' | 'neutral' | 'accent';

const tones: Record<Tone, string> = {
  ok: 'text-ok bg-ok/10 border-ok/30',
  warn: 'text-warn bg-warn/10 border-warn/30',
  crit: 'text-crit bg-crit/10 border-crit/30',
  neutral: 'text-muted bg-raised border-line',
  accent: 'text-accent bg-accent/10 border-accent/30',
};

// One place decides what every status looks like. Colour is never the only signal: the text label is always shown.
const toneOf: Record<string, Tone> = {
  HEALTHY: 'ok',
  RUNNING: 'ok',
  ACTIVE: 'ok',
  RESOLVED: 'ok',
  WARNING: 'warn',
  DEPLOYING: 'warn',
  PAUSED: 'warn',
  MAINTENANCE: 'warn',
  ACKNOWLEDGED: 'warn',
  INVESTIGATING: 'warn',
  CRITICAL: 'crit',
  OFFLINE: 'crit',
  FAILED: 'crit',
  OPEN: 'crit',
  INFO: 'accent',
  STOPPED: 'neutral',
  ARCHIVED: 'neutral',
  CLOSED: 'neutral',
  PRODUCTION: 'accent',
  STAGING: 'neutral',
  DEVELOPMENT: 'neutral',
  ADMIN: 'accent',
  DEVOPS: 'neutral',
  VIEWER: 'neutral',
  LEAD: 'accent',
  MEMBER: 'neutral',
};

export function Badge({ value, tone, label, onArt }: { value: string; tone?: Tone; label?: string; /** sits on coloured artwork: dark pill, coloured dot */ onArt?: boolean }) {
  const t = tone ?? toneOf[value] ?? 'neutral';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${
        onArt ? 'border-white/15 bg-black/55 text-white backdrop-blur-sm' : tones[t]
      }`}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" style={onArt ? { color: toneColor(t) } : undefined} />
      {label ?? humanize(value)}
    </span>
  );
}

export const toneColor = (tone: Tone) =>
  ({ ok: 'var(--ok)', warn: 'var(--warn)', crit: 'var(--crit)', accent: 'var(--accent)', neutral: 'var(--muted)' })[tone];
export const statusTone = (status: string): Tone => toneOf[status] ?? 'neutral';
