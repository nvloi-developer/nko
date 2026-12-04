'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Clock, FolderOpen } from 'lucide-react';
import { MANUAL_LEAD_ACTIVITY_TYPES, MANUAL_LEAD_STATUSES, type LeadActivityType, type LeadStatus } from '@/shared/constants/enums';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/lib/cn';
import { formatDateTime } from '@/shared/lib/format';
import { dateOnly } from '@/shared/lib/vn-date';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/states';
import { useToast } from '@/shared/ui/toast';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { useSalesOptions } from '@/features/admin/shared/infrastructure/sales-options';
import { Drawer } from '@/features/admin/shared/ui/drawer';
import { LeadStatusBadge } from '@/features/admin/shared/ui/status-badge';
import { ConvertDialog } from '@/features/admin/dossiers/ui/convert-dialog';
import { interestLabel, needsDate, needsReason, sourceKey, type LeadDetail } from '../domain/lead-admin';
import { leadRepository, leadsKey } from '../infrastructure/lead.repository';

/**
 * Lead detail: contact data, status chips (date / reason when the status needs one), assignee (super_admin)
 * and next-contact date, contact log, interest history, internal note, and "Tạo hồ sơ".
 */
export function LeadDrawer({ id, onClose, onConverted }: { id: string; onClose: () => void; onConverted: (d: { id: string; code: string }) => void }) {
  const t = useTranslations('admin');
  const toast = useToast();
  const { session, can } = useAdminSession();
  const canUpdate = can('lead:update');
  const isSuper = !!session?.isSuperAdmin;
  const q = useQuery({ queryKey: [...leadsKey, 'detail', id], queryFn: () => leadRepository.get(id) });
  const options = useSalesOptions();
  const l = q.data;

  const [pending, setPending] = useState<LeadStatus | null>(null);
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [actType, setActType] = useState<LeadActivityType>('CALL');
  const [actNote, setActNote] = useState('');
  const [note, setNote] = useState('');
  const [converting, setConverting] = useState(false);
  useEffect(() => { if (l) setNote(l.internalNote ?? ''); }, [l]);

  const inv = { invalidate: [leadsKey] };
  const status = useAdminMutation((s: LeadStatus) => leadRepository.changeStatus(id, {
    status: s, ...(needsDate(s) ? { nextContactAt: date } : {}), ...(needsReason(s) ? { lostReason: reason } : {}),
  }), { ...inv, success: (_r, s) => t('leads.statusSaved', { status: t(`leadStatus.${s}`) }), onSuccess: () => setPending(null) });
  const assign = useAdminMutation((a: string | null) => leadRepository.assign(id, a), {
    ...inv, success: (_r, a) => (a ? t('leads.assigned', { name: options.data?.staff.find((s) => s.id === a)?.fullName ?? '' }) : t('leads.unassignedDone')),
  });
  const next = useAdminMutation((d: string | null) => leadRepository.nextContact(id, d), { ...inv, success: t('leads.nextSaved') });
  const addAct = useAdminMutation(() => leadRepository.addActivity(id, actType, actNote.trim()), { ...inv, success: t('leads.logAdded'), onSuccess: () => setActNote('') });
  const saveNote = useAdminMutation(() => leadRepository.saveNote(id, note.trim() || null), { ...inv, success: t('leads.noteSaved') });

  const pick = (s: LeadStatus) => {
    if (!l) return;
    setPending(s === l.status ? null : s);
    setDate(l.nextContactAt ? dateOnly(l.nextContactAt) : '');
    setReason(l.lostReason ?? '');
  };
  const save = () => {
    if (!pending) return;
    if (needsDate(pending) && !date) return toast.show(t('leads.needDate'), 'error');
    if (needsReason(pending) && !reason) return toast.show(t('leads.needReason'), 'error');
    status.mutate(pending);
  };
  const shown = pending ?? l?.status;
  const lostReasons = (['r1', 'r2', 'r3', 'r4', 'r5', 'r6'] as const).map((k) => t(`lostReasons.${k}`));

  const footer = l && (
    l.dossier ? <Link className="btn btn-out btn-sm" href={ADMIN_ROUTES.dossier(l.dossier.id)}><FolderOpen className="i" aria-hidden /> {t('leads.hasDossier', { code: l.dossier.code })}</Link>
      : l.status === 'LOST' ? <span className="xs muted">{t('leads.footLost')}</span>
        : <><span className="xs muted" style={{ marginRight: 'auto' }}>{t('leads.footConvert')}</span>
          {can('dossier:create') && <Button size="sm" onClick={() => setConverting(true)}><FolderOpen className="i" aria-hidden /> {t('leads.toDossier')}</Button>}</>
  );

  return (
    <>
      <Drawer open onOpenChange={(v) => !v && onClose()} title={t('leads.drawerTitle')} closeLabel={t('common.close')} footer={footer}>
        {!l ? <><Skeleton style={{ height: 24 }} /><Skeleton style={{ height: 200, marginTop: 16 }} /></> : (
          <>
            <div className="row between"><b style={{ fontSize: 18, color: 'var(--heading)' }}>{l.fullName}</b><LeadStatusBadge status={l.status} /></div>
            {l.flags.length > 0 && (
              <div className="mt8">
                {l.flags.includes('LATE') && <span className="flagbad sm"><AlertTriangle className="i" aria-hidden /> {t('leads.flagLate')}</span>}
                {l.flags.includes('OVERDUE') && <span className="flagbad sm"><Clock className="i" aria-hidden /> {t('leads.tabLate')}</span>}
              </div>
            )}
            <LeadFacts l={l} />

            {canUpdate && l.status !== 'CONVERTED' && (
              <>
                <div className="sect">{t('leads.secStatus')}</div>
                <div className="chips">
                  {MANUAL_LEAD_STATUSES.map((s) => <button key={s} type="button" className={cn('chipbtn', shown === s && 'on')} aria-pressed={shown === s} onClick={() => pick(s)}>{t(`leadStatus.${s}`)}</button>)}
                </div>
                {pending && needsDate(pending) && (
                  <div className="field mt16"><label htmlFor="ld-date">{pending === 'CONSIDERING' ? t('leads.dateConsidering') : t('leads.dateNurture')}</label>
                    <input className="inp" id="ld-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
                )}
                {pending && needsReason(pending) && (
                  <div className="field mt16"><label htmlFor="ld-reason">{t('leads.lostReason')}</label>
                    <select className="inp" id="ld-reason" value={reason} onChange={(e) => setReason(e.target.value)}>
                      <option value="">{t('leads.pickReason')}</option>
                      {lostReasons.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select></div>
                )}
                {pending && (
                  <div className="row mt8"><Button size="xs" variant="dark" loading={status.isPending} onClick={save}>{t('leads.saveStatus')}</Button>
                    <button type="button" className="lnk" onClick={() => setPending(null)}>{t('common.cancel')}</button></div>
                )}

                <div className="sect">{t('leads.secAssign')}</div>
                <div className="f2c">
                  <div className="field">
                    <label htmlFor="ld-as">{t('leads.assigneeLabel')}</label>
                    {isSuper ? (
                      <select className="inp" id="ld-as" value={l.assignee?.id ?? ''} disabled={assign.isPending} onChange={(e) => assign.mutate(e.target.value || null)}>
                        <option value="">— {t('leads.unassigned')} —</option>
                        {(options.data?.staff ?? []).map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
                      </select>
                    ) : (<><div className="inp" style={{ background: 'var(--surface2)' }}>{l.assignee?.fullName ?? t('leads.unassigned')}</div><div className="xs muted">{t('leads.assignHint')}</div></>)}
                  </div>
                  <div className="field">
                    <label htmlFor="ld-next">{t('leads.nextLabel')}</label>
                    <input className="inp" id="ld-next" type="date" defaultValue={l.nextContactAt ? dateOnly(l.nextContactAt) : ''} key={l.nextContactAt ?? 'none'}
                      onChange={(e) => next.mutate(e.target.value || null)} />
                  </div>
                </div>

                <div className="sect">{t('leads.secLog')}</div>
                <div className="box">
                  <div className="f2c">
                    <select className="inp" aria-label={t('leads.secLog')} value={actType} onChange={(e) => setActType(e.target.value as LeadActivityType)}>
                      {MANUAL_LEAD_ACTIVITY_TYPES.map((a) => <option key={a} value={a}>{t(`leadActivity.${a}`)}</option>)}
                    </select><span />
                  </div>
                  <textarea className="inp mt8" rows={2} maxLength={2000} placeholder={t('leads.logPh')} aria-label={t('leads.logPh')} value={actNote} onChange={(e) => setActNote(e.target.value)} />
                  <div className="mt8"><Button size="xs" variant="outline" loading={addAct.isPending} onClick={() => (actNote.trim() ? addAct.mutate(undefined) : toast.show(t('leads.logNeedText'), 'error'))}>{t('leads.logAdd')}</Button></div>
                </div>
              </>
            )}
            {!canUpdate && <div className="sect">{t('leads.secLog')}</div>}
            <ul className="log mt16">
              {l.activities.length === 0 ? <li className="int"><span className="muted">{t('leads.logEmpty')}</span></li> : l.activities.map((a) => (
                <li key={a.id} className={a.type === 'STATUS_CHANGE' || a.type === 'ASSIGN' || a.type === 'CREATED' ? 'int' : undefined}>
                  <b>{t(`leadActivity.${a.type}`)}</b>{a.toStatus && <> → {t(`leadStatus.${a.toStatus}`)}</>} · <span className="who">{a.actor?.fullName ?? t('dossiers.system')} · {formatDateTime(a.createdAt)}</span>
                  {a.note && <div>{a.note}</div>}
                </li>
              ))}
            </ul>

            <div className="sect">{t('leads.secInterests', { n: l.interests.length })}</div>
            {l.interests.length === 0 ? <p className="small muted">—</p> : (
              <ul className="sortable">
                {[...l.interests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((i) => (
                  <li key={i.id} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                    <b>{interestLabel(i) ?? t('leads.general')}</b>
                    <span className="xs muted">{formatDateTime(i.createdAt)} · {t(`leadSource.${i.source}`)} · {i.locale.toUpperCase()}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="field mt24">
              <label htmlFor="lead-note">{t('leads.note')}</label>
              <textarea id="lead-note" className="inp" rows={3} value={note} disabled={!canUpdate} onChange={(e) => setNote(e.target.value)} maxLength={5000} />
              {canUpdate && <div className="mt8"><Button size="xs" variant="outline" loading={saveNote.isPending} disabled={note === (l.internalNote ?? '')} onClick={() => saveNote.mutate(undefined)}>{t('leads.saveNote')}</Button></div>}
            </div>
          </>
        )}
      </Drawer>
      {converting && l && <ConvertDialog lead={l} onClose={() => setConverting(false)} onCreated={(d) => { setConverting(false); onConverted(d); }} />}
    </>
  );
}

function LeadFacts({ l }: { l: LeadDetail }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  return (
    <dl className="kv mt16">
      <dt>{t('leads.phone')}</dt><dd><a href={`tel:${l.phone}`}>{l.phone}</a></dd>
      <dt>{t('leads.email')}</dt><dd>{l.email ?? '—'}</dd>
      <dt>{t('leads.route')}</dt><dd>{te(`track.${l.track}`)} · {te(`studyLevel.${l.studyLevel}`)}</dd>
      <dt>{t('leads.colSource')}</dt><dd>{t(`leadSource.${sourceKey(l.source)}`)}</dd>
      <dt>{t('leads.createdAt')}</dt><dd>{formatDateTime(l.createdAt)}</dd>
      <dt>{t('leads.webAccount')}</dt><dd>{l.hasAccount ? t('leads.webAccountYes') : t('leads.webAccountNo')}</dd>
      {l.createdBy && <><dt>{t('leads.createdBy')}</dt><dd>{l.createdBy.fullName}</dd></>}
      {l.consentedAt && <><dt>{t('leads.consentedAt')}</dt><dd>{formatDateTime(l.consentedAt)}</dd></>}
    </dl>
  );
}
