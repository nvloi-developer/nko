'use client';
import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { DOSSIER_PHASES, DOSSIER_STATUS_KINDS, type DossierPhase, type DossierStatusKind } from '@/shared/constants/enums';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Skeleton } from '@/shared/ui/states';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { PageTabs } from '@/features/admin/shared/ui/work-list';
import { GuidePostSelect } from '@/features/admin/posts/ui/guide-post-select';
import { EMAIL_VARIABLES, type DossierStatus } from '../domain/dossier-admin';
import { configRepository, emailTemplatesKey, type EmailTemplate, type StatusPatch } from '../infrastructure/config.repository';
import { dossierStatusesKey, useDossierStatuses } from '../infrastructure/dossier.repository';

type CfgTab = 'all' | 'vn' | 'kr';
const inv = { invalidate: [dossierStatusesKey] };

/** /admin/dossier-statuses (super admin): order, names, tracks, call / email rules, kinds; flags & exits templates. */
export function StatusConfigView() {
  const t = useTranslations('admin');
  const statuses = useDossierStatuses();
  const templates = useQuery({ queryKey: emailTemplatesKey, queryFn: configRepository.templates });
  const [tab, setTab] = useState<CfgTab>('all');
  const [adding, setAdding] = useState(false);
  const [tpl, setTpl] = useState<{ title: string; subject: string; body: string; save: (b: { subject: string; body: string }) => Promise<void> } | null>(null);
  const [deleting, setDeleting] = useState<DossierStatus | null>(null);

  const patch = useAdminMutation((v: { id: string; b: StatusPatch }) => configRepository.updateStatus(v.id, v.b), { ...inv, success: t('dossierStatuses.saved') });
  const order = useAdminMutation((ids: string[]) => configRepository.reorder(ids), { ...inv, success: t('dossierStatuses.saved') });
  const tplToggle = useAdminMutation((v: { key: string; enabled: boolean }) => configRepository.updateTemplate(v.key, { enabled: v.enabled }), {
    invalidate: [emailTemplatesKey], success: t('dossierStatuses.saved'),
  });

  const all = [...(statuses.data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const list = tab === 'all' ? all : all.filter((s) => (tab === 'vn' ? s.forVn : s.forKr));

  /** Swap with the neighbour in the visible list, then send the full order. */
  const move = (s: DossierStatus, dir: -1 | 1) => {
    const i = list.findIndex((x) => x.id === s.id);
    const other = list[i + dir];
    if (!other) return;
    const ids = all.map((x) => x.id);
    const a = ids.indexOf(s.id);
    const b = ids.indexOf(other.id);
    [ids[a], ids[b]] = [ids[b], ids[a]];
    order.mutate(ids);
  };
  const set = (s: DossierStatus, b: StatusPatch) => patch.mutate({ id: s.id, b });

  return (
    <>
      <PageHeader title={t('dossierStatuses.title')} crumb={t('dossierStatuses.crumb')}
        actions={<Button size="sm" onClick={() => setAdding(true)}><Plus className="i" aria-hidden /> {t('dossierStatuses.add')}</Button>} />
      <div className="note-in" style={{ marginBottom: 12 }}>{t.rich('dossierStatuses.intro', { b: (c) => <b>{c}</b> })}</div>
      <PageTabs label={t('dossierStatuses.title')} value={tab} onChange={setTab}
        items={[{ key: 'all', label: t('dossierStatuses.tabAll') }, { key: 'vn', label: t('dossierStatuses.tabVn') }, { key: 'kr', label: t('dossierStatuses.tabKr') }]} />
      <div className="card">
        {!statuses.data ? <Skeleton style={{ height: 320 }} /> : (
          <div className="tscroll" style={{ border: 'none', borderRadius: 0 }}>
            <table className="t cfg">
              <thead><tr>
                <th /><th>#</th><th>{t('dossierStatuses.colName')}</th><th>{t('dossierStatuses.colPhase')}</th><th>{t('dossierStatuses.colVn')}</th><th>{t('dossierStatuses.colKr')}</th>
                <th>{t('dossierStatuses.colCall')}</th><th>{t('dossierStatuses.colEmail')}</th><th>{t('dossierStatuses.colKind')}</th><th>{t('dossierStatuses.colGuide')}</th><th>{t('dossierStatuses.colUsed')}</th><th />
              </tr></thead>
              <tbody>
                {list.map((s, i) => (
                  <tr key={s.id} className={s.isHidden ? 'hid' : undefined}>
                    <td><div className="ord">
                      <button type="button" aria-label={t('dossierStatuses.up')} disabled={i === 0 || order.isPending} onClick={() => move(s, -1)}><ChevronUp className="i" aria-hidden /></button>
                      <button type="button" aria-label={t('dossierStatuses.down')} disabled={i === list.length - 1 || order.isPending} onClick={() => move(s, 1)}><ChevronDown className="i" aria-hidden /></button>
                    </div></td>
                    <td className="muted">{i + 1}</td>
                    <td>
                      <NameInput value={s.name} label={t('dossierStatuses.colName')} onSave={(name) => set(s, { name })} />
                      <div className="row wrapf" style={{ gap: 4 }}>
                        {s.isHidden && <span className="badge" style={{ fontSize: 10.5 }}>{t('dossierStatuses.hidden')}</span>}
                        {s.branchGroup && <span className="badge" style={{ fontSize: 10.5 }}>{t('dossierStatuses.branch')}</span>}
                        {s.marksPaid && <span className="badge b-ok" style={{ fontSize: 10.5 }}>{t('dossierStatuses.paidMark')}</span>}
                        {s.isSetback && <span className="badge b-danger" style={{ fontSize: 10.5 }}>{t('dossierStatuses.setback')}</span>}
                      </div>
                    </td>
                    <td className="small muted nowrap">{s.phase} · {t(`phase.${s.phase}`)}</td>
                    <td><input type="checkbox" checked={s.forVn} aria-label={t('dossierStatuses.colVn')} onChange={(e) => set(s, { forVn: e.target.checked })} /></td>
                    <td><input type="checkbox" checked={s.forKr} aria-label={t('dossierStatuses.colKr')} onChange={(e) => set(s, { forKr: e.target.checked })} /></td>
                    <td><input type="checkbox" checked={s.requiresCall} aria-label={t('dossierStatuses.colCall')} onChange={(e) => set(s, { requiresCall: e.target.checked })} /></td>
                    <td className="nowrap">
                      <Toggle on={s.emailEnabled} label={t('dossierStatuses.colEmail')} onChange={(v) => set(s, { emailEnabled: v })} />{' '}
                      {s.emailEnabled && <button type="button" className="lnk xs" onClick={() => setTpl({
                        title: s.name, subject: s.emailSubject, body: s.emailBody, save: (b) => configRepository.updateStatus(s.id, { emailSubject: b.subject, emailBody: b.body }),
                      })}>{t('dossierStatuses.editTpl')}</button>}
                    </td>
                    <td>
                      <select className="inp" style={{ padding: '5px 8px', fontSize: 13, minWidth: 140 }} value={s.kind} aria-label={t('dossierStatuses.colKind')}
                        onChange={(e) => set(s, { kind: e.target.value as DossierStatusKind })}>
                        {DOSSIER_STATUS_KINDS.map((k) => <option key={k} value={k}>{t(`statusKind.${k}`)}</option>)}
                      </select>
                    </td>
                    <td><GuidePostSelect value={s.guidePostId} label={t('dossierStatuses.colGuide')} onChange={(guidePostId) => set(s, { guidePostId })} /></td>
                    <td className="small mono nowrap">{t('dossierStatuses.used', { n: s.usedCount })}</td>
                    <td className="nowrap">
                      {(s.usedCount > 0 || s.isHidden) && <button type="button" className="lnk xs" onClick={() => set(s, { isHidden: !s.isHidden })}>{s.isHidden ? t('dossierStatuses.show') : t('dossierStatuses.hide')}</button>}
                      {s.usedCount === 0 && <>{s.isHidden && ' · '}<button type="button" className="lnk xs" style={{ color: 'var(--danger)' }} onClick={() => setDeleting(s)}>{t('dossierStatuses.delete')}</button></>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card mt16" style={{ padding: 18 }}>
        <b>{t('dossierStatuses.flagsTitle')}</b>
        <table className="t mt8">
          <thead><tr><th>{t('dossierStatuses.fName')}</th><th>{t('dossierStatuses.fType')}</th><th>{t('dossierStatuses.fEmail')}</th></tr></thead>
          <tbody>
            {(templates.data ?? []).map((x: EmailTemplate) => (
              <tr key={x.key}>
                <td>{x.name}</td>
                <td className="small">{t(x.key === 'WITHDRAWN' ? 'dossierStatuses.typeExit' : 'dossierStatuses.typeFlag')}</td>
                <td className="nowrap">
                  <Toggle on={x.enabled} label={t('dossierStatuses.fEmail')} onChange={(v) => tplToggle.mutate({ key: x.key, enabled: v })} />{' '}
                  {x.enabled && <button type="button" className="lnk xs" onClick={() => setTpl({
                    title: x.name, subject: x.subject, body: x.body, save: (b) => configRepository.updateTemplate(x.key, b),
                  })}>{t('dossierStatuses.editTpl')}</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {adding && <AddStatusDialog onClose={() => setAdding(false)} />}
      {tpl && <TemplateDialog {...tpl} onClose={() => setTpl(null)} />}
      {deleting && <DeleteDialog s={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}

function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <span className={cn('tgl', on && 'on')} role="switch" aria-checked={on} aria-label={label} tabIndex={0}
      onClick={() => onChange(!on)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onChange(!on); } }} />
  );
}

/** Saves on blur / Enter when the name changed; Escape restores. */
function NameInput({ value, label, onSave }: { value: string; label: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) { setPrev(value); setV(value); }
  const commit = () => { const n = v.trim(); if (n && n !== value) onSave(n); else setV(value); };
  return (
    <input className="nmi" value={v} maxLength={120} aria-label={label} onChange={(e) => setV(e.target.value)} onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setV(value); }} />
  );
}

function TemplateDialog({ title, subject, body, save, onClose }: {
  title: string; subject: string; body: string; save: (b: { subject: string; body: string }) => Promise<void>; onClose: () => void;
}) {
  const t = useTranslations('admin.dossierStatuses');
  const tc = useTranslations('admin.common');
  const [s, setS] = useState(subject);
  const [b, setB] = useState(body);
  const area = useRef<HTMLTextAreaElement>(null);
  const m = useAdminMutation(() => save({ subject: s.trim(), body: b }), { invalidate: [dossierStatusesKey, emailTemplatesKey], success: t('tplSaved'), onSuccess: onClose });
  const insert = (v: string) => {
    const el = area.current;
    const token = `{${v}}`;
    if (!el) return setB((x) => x + token);
    const start = el.selectionStart ?? b.length;
    const end = el.selectionEnd ?? b.length;
    setB(b.slice(0, start) + token + b.slice(end));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start + token.length, start + token.length); });
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('tplTitle', { name: title })} closeLabel={tc('close')} className="wide"
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{tc('cancel')}</Button><Button size="sm" loading={m.isPending} disabled={!s.trim()} onClick={() => m.mutate(undefined)}>{t('tplSave')}</Button></>}>
      <div className="field"><label htmlFor="tp-s">{t('tplSubject')}</label><input className="inp" id="tp-s" maxLength={200} value={s} onChange={(e) => setS(e.target.value)} /></div>
      <div className="field"><label htmlFor="tp-b">{t('tplBody')}</label><textarea ref={area} className="inp" id="tp-b" rows={9} maxLength={10000} value={b} onChange={(e) => setB(e.target.value)} /></div>
      <div className="xs muted">{t('tplVars')}</div>
      <div className="row wrapf mt8" style={{ gap: 6 }}>
        {EMAIL_VARIABLES.map((v) => <button key={v} type="button" className="chipbtn" onClick={() => insert(v)}>{`{${v}}`}</button>)}
      </div>
      <p className="xs muted mt8">{t('tplNote')}</p>
    </Dialog>
  );
}

function AddStatusDialog({ onClose }: { onClose: () => void }) {
  const t = useTranslations('admin');
  const [name, setName] = useState('');
  const [phase, setPhase] = useState<DossierPhase>('D');
  const [forVn, setForVn] = useState(true);
  const [forKr, setForKr] = useState(true);
  const m = useAdminMutation(() => configRepository.createStatus({ name: name.trim(), phase, forVn, forKr }), { ...inv, success: t('dossierStatuses.added'), onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('dossierStatuses.addTitle')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={m.isPending} disabled={!name.trim()} onClick={() => m.mutate(undefined)}>{t('dossierStatuses.add')}</Button></>}>
      <div className="field"><label htmlFor="as-n">{t('dossierStatuses.addName')}</label><input className="inp" id="as-n" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="field"><label htmlFor="as-p">{t('dossierStatuses.addPhase')}</label>
        <select className="inp" id="as-p" value={phase} onChange={(e) => setPhase(e.target.value as DossierPhase)}>
          {DOSSIER_PHASES.map((p) => <option key={p} value={p}>{p} · {t(`phase.${p}`)}</option>)}
        </select></div>
      <label className="check"><input type="checkbox" checked={forVn} onChange={(e) => setForVn(e.target.checked)} /> {t('dossierStatuses.colVn')}</label>
      <label className="check"><input type="checkbox" checked={forKr} onChange={(e) => setForKr(e.target.checked)} /> {t('dossierStatuses.colKr')}</label>
      <p className="xs muted mt8">{t('dossierStatuses.addHint')}</p>
    </Dialog>
  );
}

function DeleteDialog({ s, onClose }: { s: DossierStatus; onClose: () => void }) {
  const t = useTranslations('admin');
  const m = useAdminMutation(() => configRepository.deleteStatus(s.id), { ...inv, success: t('dossierStatuses.saved'), onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('dossierStatuses.deleteConfirm', { name: s.name })} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button variant="danger" size="sm" loading={m.isPending} onClick={() => m.mutate(undefined)}>{t('dossierStatuses.delete')}</Button></>}>
      <p className="small">{t('dossierStatuses.deleteHint')}</p>
    </Dialog>
  );
}
