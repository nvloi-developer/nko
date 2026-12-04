'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Link2 } from 'lucide-react';
import { INTAKE_MONTHS, type IntakeMonth } from '@/shared/constants/enums';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { useToast } from '@/shared/ui/toast';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { useSalesOptions } from '@/features/admin/shared/infrastructure/sales-options';
import { formatIntake, renderTemplate, type DossierDetail, type DossierStatus } from '../domain/dossier-admin';
import { dossierRepository, dossiersKey } from '../infrastructure/dossier.repository';

const inv = { invalidate: [dossiersKey] };
const WITHDRAW_KEYS = ['r1', 'r2', 'r3', 'r4', 'r5'] as const;

export function WithdrawDialog({ d, onClose }: { d: DossierDetail; onClose: () => void }) {
  const t = useTranslations('admin');
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const m = useAdminMutation(() => dossierRepository.withdraw(d.id, reason, note.trim() || undefined), { ...inv, success: t('dossiers.withdrawDone'), onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('dossiers.withdrawTitle')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="danger" size="sm" loading={m.isPending} onClick={() => (reason ? m.mutate(undefined) : toast.show(t('dossiers.withdrawReason'), 'error'))}>{t('dossiers.withdrawConfirm')}</Button></>}>
      <p className="small">{t.rich('dossiers.withdrawIntro', { code: d.code, b: (c) => <b>{c}</b> })}</p>
      <div className="field"><label htmlFor="wd-r">{t('dossiers.withdrawReason')}</label>
        <select className="inp" id="wd-r" value={reason} onChange={(e) => setReason(e.target.value)}>
          <option value="">{t('leads.pickReason')}</option>
          {WITHDRAW_KEYS.map((k) => <option key={k} value={t(`withdrawReasons.${k}`)}>{t(`withdrawReasons.${k}`)}</option>)}
        </select></div>
      <textarea className="inp" rows={2} maxLength={1000} placeholder={t('dossiers.withdrawNote')} aria-label={t('dossiers.withdrawNote')} value={note} onChange={(e) => setNote(e.target.value)} />
    </Dialog>
  );
}

export function ReassignDialog({ d, onClose }: { d: DossierDetail; onClose: () => void }) {
  const t = useTranslations('admin');
  const options = useSalesOptions();
  const staff = (options.data?.staff ?? []).filter((s) => s.id !== d.assignee?.id);
  const [to, setTo] = useState('');
  const pick = to || staff[0]?.id || '';
  const m = useAdminMutation(() => dossierRepository.reassign(d.id, pick), { ...inv, success: t('dossiers.reassigned', { name: staff.find((s) => s.id === pick)?.fullName ?? '' }), onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('dossiers.reassignTitle')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={m.isPending} disabled={!pick} onClick={() => m.mutate(undefined)}>{t('dossiers.reassignBtn')}</Button></>}>
      <div className="field"><label htmlFor="ra-u">{t('dossiers.reassignTo', { code: d.code })}</label>
        <select className="inp" id="ra-u" value={pick} onChange={(e) => setTo(e.target.value)}>{staff.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}</select></div>
      <p className="xs muted">{t('dossiers.reassignHint')}</p>
    </Dialog>
  );
}

/** After "Bị từ chối" / "Trượt visa": close as failed and open a linked dossier at the start (approved documents copied). */
export function RelinkDialog({ d, onClose }: { d: DossierDetail; onClose: () => void }) {
  const t = useTranslations('admin');
  const router = useRouter();
  const options = useSalesOptions();
  const [schoolId, setSchoolId] = useState(d.school?.id ?? '');
  const [year, setYear] = useState(String(d.intakeYear ?? new Date().getFullYear() + 1));
  const [month, setMonth] = useState<IntakeMonth | ''>(d.intakeMonth ?? '');
  const [keepPaid, setKeepPaid] = useState(d.paid);
  const m = useAdminMutation(() => dossierRepository.relink(d.id, { schoolId: schoolId || null, intakeYear: year ? Number(year) : null, intakeMonth: month || null, keepPaid }), {
    ...inv, success: (r) => t('dossiers.relinked', { code: r.code }), onSuccess: (r) => { onClose(); router.push(ADMIN_ROUTES.dossier(r.id)); },
  });
  const ok = d.documents.filter((x) => x.status === 'APPROVED').length;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('dossiers.relinkTitle')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={m.isPending} onClick={() => m.mutate(undefined)}><Link2 className="i" aria-hidden /> {t('dossiers.relinkBtn')}</Button></>}>
      <p className="small">{t.rich('dossiers.relinkIntro', { code: d.code, b: (c) => <b>{c}</b> })}</p>
      <div className="f2c mt16">
        <div className="field"><label htmlFor="rl-sc">{t('leads.convSchool')}</label>
          <select className="inp" id="rl-sc" value={schoolId} onChange={(e) => setSchoolId(e.target.value)}>
            <option value="">{t('leads.convSchoolNone')}</option>
            {(options.data?.schools ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select></div>
        <div className="field"><label htmlFor="rl-y">{t('leads.convYear')}</label><input className="inp" id="rl-y" type="number" min={2000} max={2100} value={year} onChange={(e) => setYear(e.target.value)} /></div>
      </div>
      <div className="field"><label htmlFor="rl-m">{t('leads.convMonth')}</label>
        <select className="inp" id="rl-m" value={month} onChange={(e) => setMonth(e.target.value as IntakeMonth | '')}>
          <option value="">{t('leads.noMonth')}</option>
          {INTAKE_MONTHS.map((x) => <option key={x} value={x}>{t(`intakeMonth.${x}`)}</option>)}
        </select></div>
      <div className="ok-in">{t.rich('dossiers.relinkCopy', { n: ok, b: (c) => <b>{c}</b> })}</div>
      {d.paid && <label className="check mt8"><input type="checkbox" checked={keepPaid} onChange={(e) => setKeepPaid(e.target.checked)} /> {t('dossiers.relinkPaid')}</label>}
    </Dialog>
  );
}

export function EmailPreviewDialog({ d, status, onClose }: { d: DossierDetail; status: Pick<DossierStatus, 'name' | 'emailSubject' | 'emailBody'>; onClose: () => void }) {
  const t = useTranslations('admin');
  const vars = {
    ten_hoc_vien: d.fullName, ma_ho_so: d.code, trang_thai: status.name, tu_van_vien: d.assigneeContact?.fullName ?? 'NKO',
    sdt_tu_van: d.assigneeContact?.phone ?? '', truong: d.school?.name ?? '', ky_nhap_hoc: formatIntake(d.intakeYear, d.intakeMonth),
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('dossiers.previewTitle')} closeLabel={t('common.close')}
      footer={<Button variant="outline" size="sm" onClick={onClose}>{t('common.close')}</Button>}>
      <div className="small muted">{t('dossiers.previewTo', { email: d.email ?? '' })}</div>
      <div className="tplprev mt8"><b>{renderTemplate(status.emailSubject, vars)}</b>{'\n\n'}{renderTemplate(status.emailBody, vars)}</div>
      <div className="xs muted mt8">{t('dossiers.previewHint')}</div>
    </Dialog>
  );
}
