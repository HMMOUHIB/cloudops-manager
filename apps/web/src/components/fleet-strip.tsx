import { formatDayTime, percent } from '@/lib/format';

interface Cell {
  time: string;
  availability: number | null;
}

const cellColor = (a: number | null) =>
  a === null ? 'var(--line)' : a >= 99.5 ? 'color-mix(in srgb, var(--ok) 62%, transparent)' : a >= 50 ? 'var(--warn)' : 'var(--crit)';

/**
 * Availability strip: one segment per time bucket. Bone = reachable, amber = partly unreachable,
 * red = mostly unreachable, grey = no sample (e.g. maintenance). The figure next to it carries the exact value.
 */
export function FleetStrip({ cells, name, compact }: { cells: Cell[]; name: string; compact?: boolean }) {
  if (cells.length === 0) {
    return <span className="text-[13px] text-muted">No samples</span>;
  }
  return (
    <div className={`flex ${compact ? 'h-3' : 'h-6'} items-stretch gap-px`} role="img" aria-label={`Availability history of ${name}`}>
      {cells.map((c) => (
        <span
          key={c.time}
          title={`${formatDayTime(c.time)}: ${percent(c.availability, 0)} reachable`}
          className="min-w-[2px] flex-1 rounded-[1px]"
          style={{ background: cellColor(c.availability) }}
        />
      ))}
    </div>
  );
}
