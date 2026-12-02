'use client';
import type { SchoolCard as Model } from '../domain/school.types';
import { SchoolCard } from './school-card';

/** Client grid so cards can report clicks (search analytics) — used by home, favorites, similar schools. */
export function SchoolGrid({ schools, className = 'grid g3 sgrid', onOpen, priorityCount = 0 }: { schools: Model[]; className?: string; onOpen?: (s: Model) => void; priorityCount?: number }) {
  return <div className={className}>{schools.map((s, i) => <SchoolCard key={s.id} school={s} onOpen={onOpen} priority={i < priorityCount} />)}</div>;
}
