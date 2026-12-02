'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import type { LeadStatus } from '@/shared/constants/enums';
import { formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/states';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { Drawer } from '@/features/admin/shared/ui/drawer';
import { LeadStatusBadge } from '@/features/admin/shared/ui/status-badge';
import { interestLabel, leadSteps, visaLabel } from '../domain/lead-admin';
import { leadRepository, leadsKey } from '../infrastructure/lead.repository';

/** Lead detail: stepper, form data, valid next statuses only, interest history (newest first), internal note. */
export function LeadDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const { can } = useAdminSession();
  const canUpdate = can('lead:update');
  const q = useQuery({ queryKey: [...leadsKey, 'detail', id], queryFn: () => leadRepository.get(id) });
  const [note, setNote] = useState('');
  useEffect(() => { if (q.data) setNote(q.data.internalNote ?? ''); }, [q.data]);
  const status = useAdminMutation((s: LeadStatus) => leadRepository.changeStatus(id, s), {
    success: (_r, s) => t('leads.statusChanged', { status: t(`leadStatus.${s}`) }), invalidate: [leadsKey],
  });
  const saveNote = useAdminMutation(() => leadRepository.saveNote(id, note.trim() || null), { success: t('leads.noteSaved'), invalidate: [leadsKey] });
  const l = q.data;
  const { steps, current } = l ? leadSteps(l.status) : { steps: [], current: -1 };

  return (
    <Drawer open onOpenChange={(v) => !v && onClose()} title={t('leads.drawerTitle')} closeLabel={t('common.close')}
      footer={l && (canUpdate ? <Button size="sm" loading={saveNote.isPending} disabled={note === (l.internalNote ?? '')} onClick={() => saveNote.mutate(undefined)}>{t('leads.saveNote')}</Button> : <span className="xs muted">{t('leads.readOnly')}</span>)}>
      {!l ? <><Skeleton style={{ height: 24 }} /><Skeleton style={{ height: 200, marginTop: 16 }} /></> : (
        <>
          <div className="row between"><b style={{ fontSize: 18, color: 'var(--heading)' }}>{l.fullName}</b><LeadStatusBadge status={l.status} /></div>
          <div className="stepper">{steps.map((s, i) => <span key={s} className={i < current ? 'done' : i === current ? 'cur' : ''}>{t(`leadStatus.${s}`)}</span>)}</div>
          <dl className="kv">
            <dt>{t('leads.phone')}</dt><dd><a href={`tel:${l.phone}`}>{l.phone}</a></dd>
            <dt>{t('leads.colTrack')}</dt><dd>{te(`track.${l.track}`)}</dd>
            <dt>{t('leads.level')}</dt><dd>{te(`studyLevel.${l.studyLevel}`)}</dd>
            <dt>{t('leads.visa')}</dt><dd>{visaLabel(l.visaType)}</dd>
            <dt>{t('leads.locale')}</dt><dd>{l.locale.toUpperCase()}</dd>
            <dt>{t('leads.submitted')}</dt><dd>{formatDateTime(l.createdAt)}</dd>
            <dt>{t('leads.consented')}</dt><dd>{formatDateTime(l.consentedAt)}</dd>
            <dt>{t('leads.account')}</dt><dd>{l.userId ? t('leads.accountYes') : t('leads.accountNo')}</dd>
          </dl>
          {canUpdate && l.allowedNextStatuses.length > 0 && (
            <div className="mt24">
              <b className="small">{t('leads.changeStatus')}</b>
              <div className="row mt8">{l.allowedNextStatuses.map((s) => <Button key={s} size="sm" variant={s === 'CLOSED' ? 'outline' : 'dark'} loading={status.isPending && status.variables === s} disabled={status.isPending} onClick={() => status.mutate(s)}>{t(`leadStatus.${s}`)}</Button>)}</div>
            </div>
          )}
          <div className="mt24">
            <b className="small">{t('leads.history', { n: l.interests.length })}</b>
            {l.interests.length > 1 && <div className="xs muted">{t('leads.historyMerged')}</div>}
            <ul className="sortable mt8">
              {[...l.interests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((i) => (
                <li key={i.id} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                  <b>{interestLabel(i) ?? t('leads.general')}</b>
                  <span className="xs muted">{formatDateTime(i.createdAt)} · {t(`leadSource.${i.source}`)} · {i.locale.toUpperCase()}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="field mt24">
            <label htmlFor="lead-note">{t('leads.note')}</label>
            <textarea id="lead-note" className="inp" rows={4} value={note} disabled={!canUpdate} onChange={(e) => setNote(e.target.value)} maxLength={5000} />
          </div>
        </>
      )}
    </Drawer>
  );
}
