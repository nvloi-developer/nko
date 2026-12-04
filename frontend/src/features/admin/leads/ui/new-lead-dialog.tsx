'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { MANUAL_LEAD_SOURCES, STUDY_LEVELS, TRACKS, type LeadSource, type StudyLevel, type Track } from '@/shared/constants/enums';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { useToast } from '@/shared/ui/toast';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { useSalesOptions } from '@/features/admin/shared/infrastructure/sales-options';
import { leadRepository, leadsKey } from '../infrastructure/lead.repository';

/** "Tạo lead" for phone / walk-in / referral contacts. An admin's lead is assigned to themself by the API. */
export function NewLeadDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const toast = useToast();
  const { session } = useAdminSession();
  const isSuper = !!session?.isSuperAdmin;
  const options = useSalesOptions();
  const [f, setF] = useState({ fullName: '', phone: '', email: '', source: 'HOTLINE' as LeadSource, track: 'STUDY_FROM_VN' as Track, studyLevel: 'BACHELOR' as StudyLevel, assigneeId: '', note: '' });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const create = useAdminMutation(() => leadRepository.create({
    fullName: f.fullName.trim(), phone: f.phone.trim(), email: f.email.trim() || undefined, source: f.source, track: f.track, studyLevel: f.studyLevel,
    note: f.note.trim() || undefined, ...(isSuper ? { assigneeId: f.assigneeId || null } : {}),
  }), { invalidate: [leadsKey], success: t('leads.created', { name: f.fullName.trim() }), onSuccess: (r) => onCreated(r.id) });
  const submit = () => {
    if (f.fullName.trim().length < 2 || f.phone.trim().length < 6) return toast.show(t('common.required'), 'error');
    create.mutate(undefined);
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('leads.newTitle')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={create.isPending} onClick={submit}>{t('leads.create')}</Button></>}>
      <div className="f2c">
        <div className="field"><label htmlFor="nl-name">{t('leads.fName')}</label><input className="inp" id="nl-name" maxLength={120} value={f.fullName} onChange={(e) => set('fullName', e.target.value)} /></div>
        <div className="field"><label htmlFor="nl-phone">{t('leads.fPhone')}</label><input className="inp" id="nl-phone" inputMode="tel" maxLength={30} value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
      </div>
      <div className="f2c">
        <div className="field"><label htmlFor="nl-email">{t('leads.fEmail')}</label><input className="inp" id="nl-email" type="email" placeholder={t('leads.fEmailPh')} value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
        <div className="field"><label htmlFor="nl-src">{t('leads.fSource')}</label>
          <select className="inp" id="nl-src" value={f.source} onChange={(e) => set('source', e.target.value as LeadSource)}>{MANUAL_LEAD_SOURCES.map((s) => <option key={s} value={s}>{t(`leadSource.${s}`)}</option>)}</select></div>
      </div>
      <div className="f2c">
        <div className="field"><label htmlFor="nl-tr">{t('leads.fTrack')}</label>
          <select className="inp" id="nl-tr" value={f.track} onChange={(e) => set('track', e.target.value as Track)}>{TRACKS.map((s) => <option key={s} value={s}>{te(`track.${s}`)}</option>)}</select></div>
        <div className="field"><label htmlFor="nl-lv">{t('leads.fLevel')}</label>
          <select className="inp" id="nl-lv" value={f.studyLevel} onChange={(e) => set('studyLevel', e.target.value as StudyLevel)}>{STUDY_LEVELS.map((s) => <option key={s} value={s}>{te(`studyLevel.${s}`)}</option>)}</select></div>
      </div>
      <div className="field"><label htmlFor="nl-as">{t('leads.fAssignee')}</label>
        {isSuper ? (
          <select className="inp" id="nl-as" value={f.assigneeId} onChange={(e) => set('assigneeId', e.target.value)}>
            <option value="">— {t('leads.unassigned')} —</option>
            {(options.data?.staff ?? []).map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
          </select>
        ) : <div className="inp" style={{ background: 'var(--surface2)' }}>{session?.fullName} ({t('leads.fSelf')})</div>}
      </div>
      <div className="field"><label htmlFor="nl-note">{t('leads.fNote')}</label><textarea className="inp" id="nl-note" rows={2} maxLength={2000} placeholder={t('leads.fNotePh')} value={f.note} onChange={(e) => set('note', e.target.value)} /></div>
      <div className="xs muted">{t('leads.mergeHint')}</div>
    </Dialog>
  );
}
