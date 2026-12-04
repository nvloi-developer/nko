'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { Files, FolderOpen, Link2 } from 'lucide-react';
import { INTAKE_MONTHS, STUDY_LEVELS, TRACKS, type IntakeMonth, type StudyLevel, type Track } from '@/shared/constants/enums';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { useSalesOptions } from '@/features/admin/shared/infrastructure/sales-options';
import { dossierRepository, dossiersKey } from '../infrastructure/dossier.repository';

interface LeadForConversion { id: string; fullName: string; email: string | null; track: Track; studyLevel: StudyLevel; assignee: { fullName: string } | null }

/** "Tạo hồ sơ" from a lead: route, school/intake (optional), preview of start status, documents and account link. */
export function ConvertDialog({ lead, onClose, onCreated }: { lead: LeadForConversion; onClose: () => void; onCreated: (d: { id: string; code: string }) => void }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const options = useSalesOptions();
  const [track, setTrack] = useState<Track>(lead.track);
  const [level, setLevel] = useState<StudyLevel>(lead.studyLevel);
  const [schoolId, setSchoolId] = useState('');
  const [major, setMajor] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear() + 1));
  const [month, setMonth] = useState<IntakeMonth | ''>('');
  const [email, setEmail] = useState(lead.email ?? '');
  const preview = useQuery({ queryKey: ['admin', 'dossiers', 'preview', lead.id, track, level], queryFn: () => dossierRepository.preview(lead.id, track, level) });
  const create = useAdminMutation(() => dossierRepository.create({
    leadId: lead.id, track, studyLevel: level, schoolId: schoolId || null, major: major.trim() || null,
    intakeYear: year ? Number(year) : null, intakeMonth: month || null, email: email.trim() || null,
  }), { invalidate: [dossiersKey, ['admin', 'leads']], onSuccess: onCreated });
  const p = preview.data;

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('leads.convTitle')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button>
        <Button size="sm" loading={create.isPending} disabled={!p} onClick={() => create.mutate(undefined)}><FolderOpen className="i" aria-hidden /> {t('leads.toDossier')}</Button></>}>
      <p className="small">{t.rich('leads.convIntro', { name: lead.fullName, status: p?.startStatus.name ?? '…', b: (c) => <b>{c}</b> })}</p>
      <div className="f2c mt16">
        <div className="field"><label htmlFor="cv-tr">{t('leads.fTrack')}</label>
          <select className="inp" id="cv-tr" value={track} onChange={(e) => setTrack(e.target.value as Track)}>{TRACKS.map((s) => <option key={s} value={s}>{te(`track.${s}`)}</option>)}</select></div>
        <div className="field"><label htmlFor="cv-lv">{t('leads.fLevel')}</label>
          <select className="inp" id="cv-lv" value={level} onChange={(e) => setLevel(e.target.value as StudyLevel)}>{STUDY_LEVELS.map((s) => <option key={s} value={s}>{te(`studyLevel.${s}`)}</option>)}</select></div>
      </div>
      <div className="f2c">
        <div className="field"><label htmlFor="cv-sc">{t('leads.convSchool')}</label>
          <select className="inp" id="cv-sc" value={schoolId} onChange={(e) => setSchoolId(e.target.value)}>
            <option value="">{t('leads.convSchoolNone')}</option>
            {(options.data?.schools ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></div>
        <div className="field"><label htmlFor="cv-mj">{t('leads.convMajor')}</label><input className="inp" id="cv-mj" maxLength={200} value={major} onChange={(e) => setMajor(e.target.value)} /></div>
      </div>
      <div className="f2c">
        <div className="field"><label htmlFor="cv-y">{t('leads.convYear')}</label><input className="inp" id="cv-y" type="number" min={2000} max={2100} value={year} onChange={(e) => setYear(e.target.value)} /></div>
        <div className="field"><label htmlFor="cv-m">{t('leads.convMonth')}</label>
          <select className="inp" id="cv-m" value={month} onChange={(e) => setMonth(e.target.value as IntakeMonth | '')}>
            <option value="">{t('leads.noMonth')}</option>
            {INTAKE_MONTHS.map((m) => <option key={m} value={m}>{t(`intakeMonth.${m}`)}</option>)}
          </select></div>
      </div>
      <div className="f2c">
        <div className="field"><label htmlFor="cv-em">{t('leads.email')}</label><input className="inp" id="cv-em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('leads.fEmailPh')} /></div>
        <div className="field"><label>{t('leads.convAssignee')}</label>
          <div className="inp" style={{ background: 'var(--surface2)' }}>{lead.assignee ? t('leads.convAssigneeInherit', { name: lead.assignee.fullName }) : t('leads.convAssigneeNone')}</div></div>
      </div>
      {p && (
        <>
          <div className="ok-in"><Files className="i" aria-hidden /> {t.rich('leads.convDocs', { n: p.documents, track: te(`track.${track}`), level: te(`studyLevel.${level}`), b: (c) => <b>{c}</b> })}</div>
          <div className={`${p.willLinkAccount ? 'ok-in' : 'warn-in'} mt8`}><Link2 className="i" aria-hidden /> {p.willLinkAccount
            ? t.rich('leads.convLinked', { b: (c) => <b>{c}</b> })
            : email.trim() ? t('leads.convNotLinked') : t('leads.convNoEmail')}</div>
        </>
      )}
    </Dialog>
  );
}
