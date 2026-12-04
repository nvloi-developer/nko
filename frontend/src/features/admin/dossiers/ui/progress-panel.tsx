'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Check, Link2, Mail, Phone } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { useToast } from '@/shared/ui/toast';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { SectionHead } from '@/features/admin/shared/ui/work-list';
import {
  isBackward, isClosed, nextStatus, phasesOf, reachedStatuses, stepStates, trackStatuses, type DossierDetail, type DossierStatus,
} from '../domain/dossier-admin';
import { dossierRepository, dossiersKey } from '../infrastructure/dossier.repository';
import { EmailPreviewDialog, RelinkDialog } from './dossier-dialogs';

/** "Tiến độ trạng thái": the track's steps grouped by phase, and the change-status box (or the closed box). */
export function ProgressPanel({ d, statuses, pickTo, onPicked }: { d: DossierDetail; statuses: DossierStatus[]; pickTo: string | null; onPicked: () => void }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const list = useMemo(() => trackStatuses(statuses, d.track), [statuses, d.track]);
  const states = useMemo(() => stepStates(list, d.statusId, reachedStatuses(d.events)), [list, d.statusId, d.events]);
  const idx = list.findIndex((s) => s.id === d.statusId);
  const phaseLabel = (p: string) => (p === 'F' && d.track === 'MAJOR_IN_KR' ? t('phase.F_KR') : t(`phase.${p as 'A'}`));

  return (
    <div className="dgrid2">
      <div className="card panel">
        <SectionHead title={t('dossiers.railProgress')} count={`${idx + 1}/${list.length}`} desc={t('dossiers.progressDesc', { track: te(`track.${d.track}`) })} />
        <div style={{ padding: '0 18px 14px' }}>
          <ul className="track">
            {phasesOf(list).map((p) => {
              const items = list.filter((s) => s.phase === p);
              return (
                <li key={p} className="phase">
                  <div className="pn"><span>{p} · {phaseLabel(p)}</span><span>{items.filter((s) => states.get(s.id) === 'done').length}/{items.length}</span></div>
                  {items.map((s) => {
                    const c = states.get(s.id) ?? '';
                    return (
                      <div key={s.id} className={cn('srow', c)} aria-current={c === 'cur' ? 'step' : undefined}>
                        <span className="dot">{c === 'done' && <Check className="i" aria-hidden />}</span>
                        {s.name}{s.requiresCall && <span className="tagc">{t('dossiers.callFirst')}</span>}
                        <span className="when">{c === 'cur' ? t('dossiers.current') : c === 'done' ? '✓' : ''}</span>
                      </div>
                    );
                  })}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div>{isClosed(d) ? <ClosedBox d={d} statuses={statuses} /> : <ChangeBox d={d} list={list} statuses={statuses} pickTo={pickTo} onPicked={onPicked} />}</div>
    </div>
  );
}

function ClosedBox({ d, statuses }: { d: DossierDetail; statuses: DossierStatus[] }) {
  const t = useTranslations('admin.dossiers');
  const s = statuses.find((x) => x.id === d.statusId);
  return (
    <div className="card" style={{ padding: 18 }}>
      <b>{t('closedTitle')}</b>
      <p className="small muted">{d.withdrawnAt ? t('closedWithdrawn', { reason: d.withdrawnReason ?? '' }) : s?.kind === 'SUCCESS_END' ? t('closedSuccess') : t('closedFail')}</p>
      {d.next && <p className="small"><Link className="lnk" href={ADMIN_ROUTES.dossier(d.next.id)}><Link2 className="i" aria-hidden /> {t('nextDossier', { code: d.next.code })}</Link></p>}
      <p className="small">{t('closedNote')}</p>
    </div>
  );
}

function ChangeBox({ d, list, statuses, pickTo, onPicked }: { d: DossierDetail; list: DossierStatus[]; statuses: DossierStatus[]; pickTo: string | null; onPicked: () => void }) {
  const t = useTranslations('admin.dossiers');
  const toast = useToast();
  const qc = useQueryClient();
  const { can } = useAdminSession();
  const current = statuses.find((s) => s.id === d.statusId)!;
  const def = nextStatus(list, current);
  const [to, setTo] = useState<string>(pickTo ?? def?.id ?? list.find((s) => s.id !== d.statusId)?.id ?? '');
  const [reason, setReason] = useState('');
  const [called, setCalled] = useState(false);
  const [callNote, setCallNote] = useState('');
  const [dialog, setDialog] = useState<'relink' | 'preview' | null>(null);
  useEffect(() => { if (pickTo) { setTo(pickTo); onPicked(); } }, [pickTo, onPicked]);
  useEffect(() => { setTo(def?.id ?? ''); setReason(''); setCalled(false); setCallNote(''); }, [d.statusId]); // eslint-disable-line react-hooks/exhaustive-deps

  const target = list.find((s) => s.id === to);
  const back = !!target && isBackward(list, current, target);
  const apply = useAdminMutation(() => dossierRepository.changeStatus(d.id, {
    toStatusId: to, version: d.version, ...(back ? { reason: reason.trim() } : {}), ...(target?.requiresCall ? { called, callNote: callNote.trim() } : {}),
  }), { invalidate: [dossiersKey], errorText: (code) => {
    if (code !== 'DOSSIER_CHANGED') return undefined;
    void qc.invalidateQueries({ queryKey: dossiersKey });
    return t('changed');
  } });
  const fail = list.find((s) => s.kind === 'FAIL_END');
  const submit = () => {
    if (!target) return;
    if (back && !reason.trim()) return toast.show(t('needBack'), 'error');
    if (target.requiresCall && !called) return toast.show(t('needCalled'), 'error');
    if (target.requiresCall && !callNote.trim()) return toast.show(t('needCallNote'), 'error');
    apply.mutate(undefined);
  };
  if (!can('dossier:update')) return null;

  return (
    <>
      {current.isSetback && (
        <div className="card" style={{ padding: 18, marginBottom: 14, borderColor: 'var(--danger)' }}>
          <b style={{ color: 'var(--danger)' }}>{t('setbackTitle', { status: current.name })}</b>
          <p className="small mt8">{t('setbackDesc')}</p>
          <div className="row wrapf mt8">
            {can('dossier:create') && <Button size="xs" onClick={() => setDialog('relink')}><Link2 className="i" aria-hidden /> {t('relinkBtn')}</Button>}
            {fail && <Button size="xs" variant="outline" onClick={() => setTo(fail.id)}>{t('failBtn')}</Button>}
          </div>
        </div>
      )}
      <div className="card" style={{ padding: 18 }}>
        <b style={{ color: 'var(--heading)' }}>{t('changeStatus')}</b>
        <div className="field mt16">
          <label htmlFor="chg-to">{t('newStatus')}</label>
          <select className="inp" id="chg-to" value={to} onChange={(e) => setTo(e.target.value)}>
            {list.filter((s) => s.id !== d.statusId).map((s) => (
              <option key={s.id} value={s.id}>{isBackward(list, current, s) ? '↩ ' : ''}{s.name}{s.requiresCall ? ` · ${t('callFirst')}` : ''}</option>
            ))}
          </select>
          <div className="hint xs muted">{t('newStatusHint')}</div>
        </div>
        {back && (
          <div className="field"><label htmlFor="chg-why">{t('backReason')}</label>
            <input className="inp" id="chg-why" maxLength={500} value={reason} placeholder={t('backReasonPh')} onChange={(e) => setReason(e.target.value)} /></div>
        )}
        {target?.requiresCall && (
          <>
            <div className="warn-in"><Phone className="i" aria-hidden /> {t.rich('callWarn', { b: (c) => <b>{c}</b> })}</div>
            <label className="check mt8"><input type="checkbox" checked={called} onChange={(e) => setCalled(e.target.checked)} /> <span style={{ color: 'var(--heading)' }}>{t('called', { name: d.fullName, phone: d.phone })}</span></label>
            <textarea className="inp mt8" rows={2} maxLength={2000} placeholder={t('callNotePh')} aria-label={t('callNotePh')} value={callNote} onChange={(e) => setCallNote(e.target.value)} />
          </>
        )}
        {target && (target.emailEnabled
          ? d.email
            ? <div className="note-in mt16"><Mail className="i" aria-hidden /> {t.rich('emailNote', { status: target.name, email: d.email, b: (c) => <b>{c}</b> })} <button type="button" className="lnk" onClick={() => setDialog('preview')}>{t('preview')}</button></div>
            : <div className="xs muted mt16">{t('emailNoAddress')}</div>
          : <div className="xs muted mt16">{t('emailOff')}</div>)}
        <div className="mt16"><Button variant="dark" size="sm" loading={apply.isPending} disabled={!target} onClick={submit}>{t('apply')}</Button></div>
      </div>
      {dialog === 'relink' && <RelinkDialog d={d} onClose={() => setDialog(null)} />}
      {dialog === 'preview' && target && <EmailPreviewDialog d={d} status={target} onClose={() => setDialog(null)} />}
    </>
  );
}
