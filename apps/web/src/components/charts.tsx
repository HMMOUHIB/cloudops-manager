'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { MetricPoint, RangeKey } from '@/lib/types';
import { formatDayTime, formatTime } from '@/lib/format';

export const RANGES: { value: RangeKey; label: string }[] = [
  { value: '1h', label: '1 h' },
  { value: '6h', label: '6 h' },
  { value: '24h', label: '24 h' },
  { value: '7d', label: '7 d' },
];

export function RangeSelect({ value, onChange }: { value: RangeKey; onChange: (r: RangeKey) => void }) {
  return (
    <div role="radiogroup" aria-label="Time range" className="inline-flex cut-sm border border-line bg-canvas/70 p-0.5">
      {RANGES.map((r) => (
        <button
          key={r.value}
          type="button"
          role="radio"
          aria-checked={value === r.value}
          onClick={() => onChange(r.value)}
          className={`h-8 cut-sm px-3 text-[13px] transition-colors ${
            value === r.value ? 'bg-accent-solid font-semibold text-accent-fg' : 'text-muted hover:text-fg'
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

export interface Series {
  key: 'cpu' | 'memory' | 'storage' | 'availability' | 'responseTimeMs';
  label: string;
  color: string;
}

export function MetricChart({
  points,
  series,
  range,
  unit = '%',
  height = 240,
  domain = [0, 100],
}: {
  points: MetricPoint[];
  series: Series[];
  range: RangeKey;
  unit?: string;
  height?: number;
  domain?: [number, number | 'auto'];
}) {
  const tick = (iso: string) => (range === '7d' || range === '24h' ? formatDayTime(iso) : formatTime(iso));
  return (
    <div style={{ height }} role="img" aria-label={`${series.map((s) => s.label).join(' and ')} over the last ${range}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.16} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="time"
            tickFormatter={(v: string) => (range === '7d' || range === '24h' ? formatDayTime(v).split(',')[0] : formatTime(v))}
            stroke="var(--muted)"
            tick={{ fontSize: 12 }}
            minTickGap={48}
            tickLine={false}
          />
          <YAxis stroke="var(--muted)" tick={{ fontSize: 12 }} domain={domain} tickFormatter={(v: number) => `${v}${unit === '%' ? '%' : ''}`} tickLine={false} axisLine={false} width={44} />
          <Tooltip
            contentStyle={{ background: 'var(--raised)', border: '1px solid var(--line)', borderRadius: 6, color: 'var(--fg)' }}
            labelFormatter={(v) => tick(String(v))}
            formatter={(v, name) => [typeof v === 'number' ? `${v}${unit}` : '-', name]}
          />
          {series.map((s) => (
            <Area
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              fill={`url(#fill-${s.key})`}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChartLegend({ series }: { series: Series[] }) {
  return (
    <ul className="flex flex-wrap gap-4 text-[13px] text-muted">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span aria-hidden className="h-0.5 w-4 rounded" style={{ background: s.color }} />
          {s.label}
        </li>
      ))}
    </ul>
  );
}
