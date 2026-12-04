'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Link2, Pencil } from 'lucide-react';
import { INTAKE_MONTHS, type IntakeMonth } from '@/shared/constants/enums';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { useSalesOptions } from '@/features/admin/shared/infrastructure/sales-options';
import { SectionHead } from '@/features/admin/shared/ui/work-list';
import { formatIntake, isClosed, type DossierDetail } from '../domain/dossier-admin';
import { dossierRepository, dossiersKey, type IntakeInput } from '../infrastructure/dossier.repository';

/** "Thông tin học viên": facts, web-account link (suggested match / unlink), previous & next dossier, edit form. */
export function InfoPanel({ d }: { d: DossierDetail }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const { can } = useAdminSession();
  const editable = can('dossier:update') && !isClosed(d);
  const [editing, setEditing] = useState(false);
  const link = useAdminMutation((studentId: string | null) => dossierRepository.linkStudent(d.id, studentId), {
    invalidate: [dossiersKey], success: (_r, v) => t(v ? 'dossiers.linked' : 'dossiers.unlinked'),
  });
  const dash = '—';

  return (
    <div className="card panel">
      <SectionHead title={t('dossiers.infoTitle')} />
      <div style={{ padding: '0 18px 18px' }}>
        {editable && !d.student && d.linkSuggestion && (
          <div className="note-in" style={{ marginBottom: 14 }}>
            {t('dossiers.suggestTitle', { name: d.linkSuggestion.fullName, email: d.linkSuggestion.email })}{' '}
            <Button size="xs" variant="outline" loading={link.isPending} onClick={() => link.mutate(d.linkSuggestion!.id)}><Link2 className="i" aria-hidden /> {t('dossiers.suggestLink')}</Button>
          </div>
        )}
        <dl className="kv">
          <dt>{t('dossiers.iStudent')}</dt><dd>{d.fullName}</dd>
          <dt>{t('dossiers.iPhone')}</dt><dd>{d.phone}</dd>
          <dt>{t('dossiers.iEmail')}</dt><dd>{d.email ?? dash}</dd>
          <dt>{t('dossiers.iAccount')}</dt>
          <dd>
            {d.student ? <>{t('dossiers.iAccountYes', { email: d.student.email })}{editable && <> · <button type="button" className="lnk xs" disabled={link.isPending} onClick={() => link.mutate(null)}>{t('dossiers.unlink')}</button></>}</>
              : <span style={{ fontWeight: 400 }}>{t('dossiers.iAccountNo')}</span>}
          </dd>
          <dt>{t('dossiers.iTrack')}</dt><dd>{te(`track.${d.track}`)} · {te(`studyLevel.${d.studyLevel}`)}</dd>
          <dt>{t('dossiers.iSchool')}</dt><dd>{d.school?.name ?? dash}</dd>
          <dt>{t('dossiers.iMajor')}</dt><dd>{d.major ?? dash}</dd>
          <dt>{t('dossiers.iIntake')}</dt><dd>{formatIntake(d.intakeYear, d.intakeMonth) || dash}</dd>
          <dt>{t('dossiers.iSource')}</dt><dd>{d.source ? t(`leadSource.${d.source}`) : dash}</dd>
          <dt>{t('dossiers.iPrev')}</dt><dd>{d.previous ? <Link className="lnk" href={ADMIN_ROUTES.dossier(d.previous.id)}>{d.previous.code}</Link> : dash}</dd>
          {d.next && <><dt>{t('dossiers.iNext')}</dt><dd><Link className="lnk" href={ADMIN_ROUTES.dossier(d.next.id)}>{d.next.code}</Link></dd></>}
        </dl>
        {editable && <Button variant="outline" size="xs" style={{ marginTop: 16 }} onClick={() => setEditing(true)}><Pencil className="i" aria-hidden /> {t('dossiers.edit')}</Button>}
      </div>
      {editing && <EditDialog d={d} onClose={() => setEditing(false)} />}
    </div>
  );
}

function EditDialog({ d, onClose }: { d: DossierDetail; onClose: () => void }) {
  const t = useTranslations('admin');
  const options = useSalesOptions();
  const [f, setF] = useState({
    fullName: d.fullName, phone: d.phone, email: d.email ?? '', schoolId: d.school?.id ?? '', major: d.major ?? '',
    intakeYear: d.intakeYear ? String(d.intakeYear) : '', intakeMonth: (d.intakeMonth ?? '') as IntakeMonth | '',
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  // Only changed fields are sent (the API rejects unknown fields and keeps an audit of what changed).
  const body = (): IntakeInput & { version: number; fullName?: string; phone?: string; email?: string | null } => {
    const b: IntakeInput & { version: number; fullName?: string; phone?: string; email?: string | null } = { version: d.version };
    if (f.fullName.trim() !== d.fullName) b.fullName = f.fullName.trim();
    if (f.phone.trim() !== d.phone) b.phone = f.phone.trim();
    if ((f.email.trim() || null) !== d.email) b.email = f.email.trim() || null;
    if ((f.schoolId || null) !== (d.school?.id ?? null)) b.schoolId = f.schoolId || null;
    if ((f.major.trim() || null) !== d.major) b.major = f.major.trim() || null;
    const year = f.intakeYear ? Number(f.intakeYear) : null;
    if (year !== d.intakeYear) b.intakeYear = year;
    if ((f.intakeMonth || null) !== d.intakeMonth) b.intakeMonth = f.intakeMonth || null;
    return b;
  };
  const m = useAdminMutation(() => dossierRepository.update(d.id, body()), { invalidate: [dossiersKey], success: t('dossiers.edited'), onSuccess: onClose });

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('dossiers.editTitle')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={m.isPending} onClick={() => m.mutate(undefined)}>{t('common.save')}</Button></>}>
      <div className="f2c">
        <div className="field"><label htmlFor="ed-n">{t('dossiers.iStudent')}</label><input className="inp" id="ed-n" maxLength={120} value={f.fullName} onChange={set('fullName')} /></div>
        <div className="field"><label htmlFor="ed-p">{t('dossiers.iPhone')}</label><input className="inp" id="ed-p" type="tel" maxLength={30} value={f.phone} onChange={set('phone')} /></div>
      </div>
      <div className="field"><label htmlFor="ed-e">{t('dossiers.iEmail')}</label><input className="inp" id="ed-e" type="email" maxLength={200} value={f.email} onChange={set('email')} /></div>
      <div className="f2c">
        <div className="field"><label htmlFor="ed-s">{t('dossiers.iSchool')}</label>
          <select className="inp" id="ed-s" value={f.schoolId} onChange={set('schoolId')}>
            <option value="">{t('leads.convSchoolNone')}</option>
            {(options.data?.schools ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></div>
        <div className="field"><label htmlFor="ed-mj">{t('dossiers.iMajor')}</label><input className="inp" id="ed-mj" maxLength={200} value={f.major} onChange={set('major')} /></div>
      </div>
      <div className="f2c">
        <div className="field"><label htmlFor="ed-y">{t('leads.convYear')}</label><input className="inp" id="ed-y" type="number" min={2000} max={2100} value={f.intakeYear} onChange={set('intakeYear')} /></div>
        <div className="field"><label htmlFor="ed-m">{t('leads.convMonth')}</label>
          <select className="inp" id="ed-m" value={f.intakeMonth} onChange={set('intakeMonth')}>
            <option value="">{t('leads.noMonth')}</option>
            {INTAKE_MONTHS.map((x) => <option key={x} value={x}>{t(`intakeMonth.${x}`)}</option>)}
          </select></div>
      </div>
    </Dialog>
  );
}
