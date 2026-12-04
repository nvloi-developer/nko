'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Mail, Phone } from 'lucide-react';
import { formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { FilterChips, SectionHead, type ChipItem } from '@/features/admin/shared/ui/work-list';
import { eventGroup, type DossierDetail, type DossierEvent, type DossierStatus, type EventGroup } from '../domain/dossier-admin';
import { dossierRepository, dossiersKey } from '../infrastructure/dossier.repository';

const GROUPS: { key: Exclude<EventGroup, 'int'>; label: 'histStatus' | 'histCall' | 'histEmail' | 'histFlag' | 'histAssign' }[] = [
  { key: 'st', label: 'histStatus' },
  { key: 'call', label: 'histCall' },
  { key: 'mail', label: 'histEmail' },
  { key: 'flag', label: 'histFlag' },
  { key: 'as', label: 'histAssign' },
];

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const num = (v: unknown) => (typeof v === 'number' ? v : 0);

function useWho() {
  const t = useTranslations('admin.dossiers');
  return (e: DossierEvent) => `${e.byStudent ? t('byStudent') : (e.actor?.fullName ?? t('system'))} · ${formatDateTime(e.createdAt)}`;
}

/** "Lịch sử": every non-internal event, newest first, with filter chips by kind. */
export function HistoryPanel({ d, statuses }: { d: DossierDetail; statuses: DossierStatus[] }) {
  const t = useTranslations('admin.dossiers');
  const who = useWho();
  const [filter, setFilter] = useState('');
  const events = d.events.filter((e) => eventGroup(e) !== 'int').sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const name = (id: string | null) => statuses.find((s) => s.id === id)?.name ?? '';
  const flagName = (f: unknown) => t(f === 'ON_HOLD' ? 'flagHold' : 'flagNeed');

  const text = (e: DossierEvent): string => {
    const m = e.meta ?? {};
    switch (e.type) {
      case 'CREATED': return m.previousCode ? t('ev.CREATED_PREV', { code: str(m.previousCode), n: num(m.copiedDocuments) }) : t('ev.CREATED', { to: name(e.toStatusId) });
      case 'STATUS_CHANGE': return m.backward && e.note ? t('ev.STATUS_BACK', { to: name(e.toStatusId), reason: e.note }) : t('ev.STATUS_CHANGE', { to: name(e.toStatusId) });
      case 'CALL': return t('ev.CALL') + (e.note ? `: ${e.note}` : '');
      case 'EMAIL': return t('ev.EMAIL', { subject: e.note ?? '' });
      case 'FLAG': return t(m.on ? 'ev.FLAG_ON' : 'ev.FLAG_OFF', { flag: flagName(m.flag) }) + (e.note ? `: ${e.note}` : '');
      case 'WITHDRAWN': return t('ev.WITHDRAWN', { reason: e.note ?? '' }) + (m.note ? ` (${str(m.note)})` : '');
      case 'REASSIGNED': return t('ev.REASSIGNED');
      case 'RELINKED': return t('ev.RELINKED', { code: str(m.nextCode) });
      default: return e.note ?? '';
    }
  };

  const chips: ChipItem[] = [
    { key: '', label: t('docAll'), count: events.length },
    ...GROUPS.map((g) => ({ key: g.key, label: t(g.label), count: events.filter((e) => eventGroup(e) === g.key).length })),
  ];
  const rows = filter ? events.filter((e) => eventGroup(e) === filter) : events;

  return (
    <div className="card panel">
      <SectionHead title={t('histTitle')} count={events.length} desc={t('histDesc')} />
      <FilterChips label={t('histTitle')} items={chips} value={filter} onChange={setFilter} />
      <div style={{ padding: '4px 18px 18px' }}>
        <ul className="log mt8">
          {rows.map((e) => {
            const g = eventGroup(e);
            const cls = e.undoneAt || g === 'flag' || (e.type === 'STATUS_CHANGE' && e.meta?.backward) ? 'bad' : g === 'mail' ? 'mail' : '';
            return (
              <li key={e.id} className={cls}>
                {g === 'call' && <><Phone className="i" aria-hidden />{' '}</>}
                {g === 'mail' && <><Mail className="i" aria-hidden />{' '}</>}
                <span style={e.undoneAt ? { textDecoration: 'line-through' } : undefined}>{text(e)}</span>
                {e.undoneAt && <> <span className="badge" style={{ fontSize: 10.5 }}>{t('undoneTag')}</span></>}
                <div className="who">{who(e)}</div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** "Ghi chú nội bộ": staff-only notes, newest first. */
export function NotesPanel({ d }: { d: DossierDetail }) {
  const t = useTranslations('admin.dossiers');
  const who = useWho();
  const { can } = useAdminSession();
  const [note, setNote] = useState('');
  const notes = d.events.filter((e) => e.type === 'NOTE').sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const m = useAdminMutation(() => dossierRepository.addNote(d.id, note.trim()), { invalidate: [dossiersKey], success: t('noteSaved'), onSuccess: () => setNote('') });
  return (
    <div className="card panel">
      <SectionHead title={t('notesTitle')} count={notes.length} desc={t('notesDesc')} />
      <div style={{ padding: '0 18px 18px' }}>
        {can('dossier:update') && (
          <>
            <textarea className="inp" rows={3} maxLength={5000} placeholder={t('notePh')} aria-label={t('notePh')} value={note} onChange={(e) => setNote(e.target.value)} />
            <div className="mt8"><Button variant="dark" size="xs" loading={m.isPending} disabled={!note.trim()} onClick={() => m.mutate(undefined)}>{t('noteSave')}</Button></div>
          </>
        )}
        <ul className="log mt16">
          {notes.length ? notes.map((e) => (
            <li key={e.id} className="int"><span style={{ whiteSpace: 'pre-wrap' }}>{e.note}</span><div className="who">{who(e)}</div></li>
          )) : <li className="int muted">{t('notesEmpty')}</li>}
        </ul>
      </div>
    </div>
  );
}
