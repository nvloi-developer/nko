'use client';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TrendPoint } from '../domain/dashboard';

const dayLabel = (d: string) => { const [, m, day] = d.split('-'); return `${Number(day)}/${Number(m)}`; };

/** 30-day line chart (recharts only ships inside /admin). Sessions = charcoal, searches = brass. */
export function TrendChart({ data, labels }: { data: TrendPoint[]; labels: { sessions: string; searches: string } }) {
  return (
    <div style={{ width: '100%', height: 260 }} role="img" aria-label={`${labels.sessions} / ${labels.searches}`}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="day" tickFormatter={dayLabel} interval={4} tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} width={44} />
          <Tooltip labelFormatter={(d) => dayLabel(String(d))} contentStyle={{ borderRadius: 0, border: '1px solid var(--line)', background: 'var(--surface)', fontSize: 12 }} />
          <Line type="monotone" dataKey="sessions" name={labels.sessions} stroke="var(--char)" strokeWidth={2.4} dot={{ r: 2.5 }} activeDot={{ r: 4 }} />
          <Line type="monotone" dataKey="searches" name={labels.searches} stroke="var(--brand)" strokeWidth={2.4} dot={{ r: 2.5 }} activeDot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
