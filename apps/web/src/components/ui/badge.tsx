import { humanize } from '@/lib/format';

type Tone = 'ok' | 'warn' | 'crit' | 'neutral' | 'accent';

const tones: Record<Tone, string> = {
  ok: 'text-ok bg-transparent border-line',
  warn: 'text-warn bg-warn/10 border-warn/30',
  crit: 'text-white bg-[#c80032] border-[#c80032]',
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

export function Badge({ value, tone, label }: { value: string; tone?: Tone; label?: string }) {
  const t = tone ?? toneOf[value] ?? 'neutral';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap ${tones[t]}`}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label ?? humanize(value)}
    </span>
  );
}

export const toneColor = (tone: Tone) =>
  ({ ok: 'var(--ok)', warn: 'var(--warn)', crit: 'var(--crit)', accent: 'var(--accent)', neutral: 'var(--muted)' })[tone];
export const statusTone = (status: string): Tone => toneOf[status] ?? 'neutral';
