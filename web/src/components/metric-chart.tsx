'use client';

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Metric } from '@/lib/types';

const hour = (date: string) =>
  new Date(date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function MetricChart({ items, className = 'h-72' }: { items: Metric[]; className?: string }) {
  return (
    <div className={className} role="img" aria-label="CPU and memory over time">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={items} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="createdAt" tickFormatter={hour} stroke="var(--muted)" minTickGap={48} />
          <YAxis domain={[0, 100]} unit="%" stroke="var(--muted)" />
          <Tooltip
            labelFormatter={(value) => hour(String(value))}
            formatter={(value) => `${value}%`}
            contentStyle={{ background: 'var(--raised)', border: '1px solid var(--line)' }}
          />
          <Legend />
          <Line dataKey="cpu" name="CPU" stroke="var(--accent)" strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="memory" name="Memory" stroke="var(--moon)" strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
