'use client';
import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Check, Download, Eye, Flag, Pause, Upload } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { openSignedLink, uploadPrivateFile } from '@/shared/api/private-upload';
import { useErrorMessage } from '@/shared/api/use-error-message';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { DossierDocumentStatus } from '@/shared/constants/enums';
import { DOSSIER_FILE_ALLOWED_TYPES, DOSSIER_FILE_MAX_BYTES } from '@/shared/constants/limits';
import { ROUTES } from '@/shared/constants/routes';
import { LOCALE_INTL, toLocale } from '@/shared/config/i18n';
import { cn } from '@/shared/lib/cn';
import { formatDateTime, initials } from '@/shared/lib/format';
import { Skeleton } from '@/shared/ui/states';
import { useToast } from '@/shared/ui/toast';
import { defaultDossier, intakeLabel, phaseBar, studentSteps, type MyDocument, type MyDossier, type MyEvent } from '../domain/my-dossier';
import { myDossierRepository, myDossiersKey } from '../infrastructure/my-dossier.repository';

const P = API_ROUTES.public;
const DOC_TONE: Record<DossierDocumentStatus, string> = { MISSING: '', SUBMITTED: 'b-warn', NEEDS_FIX: 'b-danger', APPROVED: 'b-ok' };

/** /tai-khoan?tab=ho-so — the student's study-abroad file(s): status, steps, updates and documents to upload. */
export function MyDossiers() {
  const t = useTranslations('myDossier');
  const list = useQuery({ queryKey: myDossiersKey, queryFn: myDossierRepository.list });
  const [picked, setPicked] = useState<string | null>(null);
  const id = picked ?? defaultDossier(list.data ?? [])?.id ?? null;

  if (list.isPending) return <Skeleton style={{ height: 320 }} />;
  if (!list.data?.length || !id) return <div className="card stucard"><h2 style={{ fontSize: 20, color: 'var(--heading)' }}>{t('tab')}</h2><p className="muted mt8">{t('empty')}</p></div>;
  return (
    <div>
      {list.data.length > 1 && (
        <div className="fchips" role="toolbar" aria-label={t('pick')} style={{ padding: '0 0 12px' }}>
          {list.data.map((d) => (
            <button key={d.id} type="button" aria-pressed={d.id === id} className={cn('fchip', d.id === id && 'on')} onClick={() => setPicked(d.id)}>
              {d.code} · {d.statusName}{d.closedAt && <span className="cnt mute">{t('closed')}</span>}
            </button>
          ))}
        </div>
      )}
      <DossierBody id={id} />
    </div>
  );
}

function DossierBody({ id }: { id: string }) {
  const t = useTranslations('myDossier');
  const te = useTranslations('enums');
  const locale = toLocale(useLocale());
  const intl = LOCALE_INTL[locale];
  const q = useQuery({ queryKey: [...myDossiersKey, id], queryFn: () => myDossierRepository.get(id) });
  const d = q.data;
  if (!d) return <><Skeleton style={{ height: 200 }} /><Skeleton style={{ height: 320, marginTop: 16 }} /></>;

  const guideTitle = d.guidePost?.titles[locale];
  const phases = phaseBar(d.steps, d.status?.phase);
  const steps = studentSteps(d.steps, d.status?.id);
  const intake = intakeLabel(d.intakeYear, d.intakeMonth);
  const phaseName = (p: string) => (p === 'F' && d.track === 'MAJOR_IN_KR' ? t('phaseVisaKr') : t(`phase.${p as 'A'}`));
  const sub = [d.schoolName ?? t('noSchool'), d.major, intake && t('intake', { v: intake })].filter(Boolean).join(' · ');

  return (
    <>
      <div className="card stucard">
        <div className="row between wrapf" style={{ alignItems: 'flex-start', gap: 16 }}>
          <div>
            <div className="xs muted">{d.code} · {te(`track.${d.track}`)} · {te(`studyLevel.${d.studyLevel}`)}</div>
            <div className="bigstat">{d.status?.name ?? '—'}</div>
            <div className="small">{sub}</div>
          </div>
          {d.consultant && (
            <div className="ccard">
              <div className="avatar" aria-hidden>{initials(d.consultant.fullName)}</div>
              <div className="small"><strong style={{ color: 'var(--heading)' }}>{d.consultant.fullName}</strong><br />{t('consultant')}{d.consultant.phone && <><br /><a href={`tel:${d.consultant.phone}`}>{d.consultant.phone}</a> · {t('zalo')}</>}</div>
            </div>
          )}
        </div>
        <div className="phasebar" style={{ gridTemplateColumns: `repeat(${phases.length},minmax(0,1fr))` }}>
          {phases.map((p) => <div key={p.phase} className={p.state || undefined}><i /><span>{phaseName(p.phase)}</span></div>)}
        </div>
        {d.closedAt ? <div className="note-in mt16">{d.withdrawnAt ? t('closedWithdrawn') : t('closedDone')}</div> : <>
          {d.needMore && <div className="bad-in mt16"><Flag className="i" aria-hidden /> {t('needMore')}</div>}
          {d.onHold && <div className="warn-in mt16"><Pause className="i" aria-hidden /> {t('onHold')}</div>}
          {guideTitle && d.guidePost && (
            <Link className="note-in mt16 row" style={{ gap: 8 }} href={ROUTES.post(d.guidePost.slug)}>
              <BookOpen className="i" aria-hidden /><span><span className="xs muted">{t('guideRead')}</span><br /><b style={{ color: 'var(--heading)' }}>{guideTitle}</b></span>
            </Link>
          )}
        </>}
      </div>

      <div className="g2x mt16">
        <div className="card stucard">
          <b style={{ color: 'var(--heading)' }}>{t('steps')}</b>
          <div className="mt8">
            {steps.map(({ step, state }) => (
              <div key={step.id} className={cn('srow', state)} aria-current={state === 'cur' ? 'step' : undefined}>
                <span className="dot">{state === 'done' && <Check className="i" aria-hidden />}</span>{step.name}
              </div>
            ))}
          </div>
        </div>
        <History d={d} intl={intl} />
      </div>

      <Documents d={d} />
    </>
  );
}

function History({ d, intl }: { d: MyDossier; intl: string }) {
  const t = useTranslations('myDossier');
  const name = (id: string | null) => d.steps.find((s) => s.id === id)?.name ?? '';
  const docName = (m: Record<string, unknown>) => d.documents.find((x) => x.id === m.documentId)?.name ?? '';
  const text = (e: MyEvent): string => {
    const m = e.meta ?? {};
    switch (e.type) {
      case 'CREATED': return t('ev.CREATED');
      case 'STATUS_CHANGE': return t('ev.STATUS_CHANGE', { to: name(e.toStatusId) });
      case 'CALL': return t('ev.CALL');
      case 'EMAIL': return t('ev.EMAIL', { subject: e.note ?? '' });
      case 'FLAG': return t(`ev.${m.flag === 'ON_HOLD' ? 'ON_HOLD' : 'NEED_MORE'}_${m.on ? 'ON' : 'OFF'}`);
      case 'DOCUMENT': {
        const n = docName(m);
        if (!n) return t('ev.DOC');
        return m.action === 'APPROVE' ? t('ev.DOC_APPROVE', { name: n }) : m.action === 'NEEDS_FIX' ? t('ev.DOC_FIX', { name: n }) : m.action === 'ADD' ? t('ev.DOC_ADD', { name: n }) : t('ev.DOC_UPLOAD', { name: n });
      }
      case 'WITHDRAWN': return t('ev.WITHDRAWN');
      case 'REASSIGNED': return t('ev.REASSIGNED');
      case 'RELINKED': return t('ev.RELINKED');
      default: return '';
    }
  };
  const events = [...d.events].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 20);
  return (
    <div className="card stucard">
      <b style={{ color: 'var(--heading)' }}>{t('history')}</b>
      <ul className="log mt16">
        {events.length ? events.map((e) => (
          <li key={e.id} className={e.type === 'EMAIL' ? 'mail' : e.type === 'FLAG' && e.meta?.on ? 'bad' : undefined}>
            {text(e)}<div className="who">{formatDateTime(e.createdAt, intl)}</div>
          </li>
        )) : <li className="muted">{t('historyEmpty')}</li>}
      </ul>
    </div>
  );
}

function Documents({ d }: { d: MyDossier }) {
  const t = useTranslations('myDossier');
  const toast = useToast();
  const qc = useQueryClient();
  const errorMessage = useErrorMessage();
  const [busy, setBusy] = useState<string | null>(null);
  const [consenting, setConsenting] = useState(false);
  const consented = !!d.uploadConsentedAt;
  const open = !d.closedAt;
  const ok = d.documents.filter((x) => x.status === 'APPROVED').length;
  const refresh = () => qc.invalidateQueries({ queryKey: myDossiersKey });

  const consent = async () => {
    setConsenting(true);
    try {
      await myDossierRepository.consent(d.id);
      await refresh();
      toast.show(t('consentSaved'), 'success');
    } catch (e) {
      toast.show(errorMessage(e), 'error');
    } finally {
      setConsenting(false);
    }
  };
  const upload = async (doc: MyDocument, file: File) => {
    if (!consented) return toast.show(t('consentNeed'), 'error');
    setBusy(doc.id);
    const r = await uploadPrivateFile(file, { maxBytes: DOSSIER_FILE_MAX_BYTES, types: DOSSIER_FILE_ALLOWED_TYPES }, { sign: P.myDossierUploadUrl(d.id, doc.id), confirm: P.myDossierFiles(d.id, doc.id) });
    setBusy(null);
    if ('error' in r) return toast.show(t(r.error === 'tooBig' ? 'fileTooBig' : r.error === 'badType' ? 'fileBadType' : 'uploadFailed'), 'error');
    await refresh();
    toast.show(t('uploaded'), 'success');
  };
  const view = async (route: string) => { if (!(await openSignedLink(route))) toast.show(t('fileOpenFail'), 'error'); };

  return (
    <div className="card stucard mt16">
      <div className="row between wrapf"><b style={{ color: 'var(--heading)' }}>{t('docs', { ok, total: d.documents.length })}</b><span className="xs muted">{t('docsHint')}</span></div>
      {open && !consented && (
        <div className="note-in mt16">
          <label className="check" style={{ color: 'var(--heading)' }}>
            <input type="checkbox" checked={false} disabled={consenting} onChange={(e) => { if (e.target.checked) void consent(); }} />
            <span>{t.rich('consent', { link: (c) => <Link href={ROUTES.privacy} target="_blank" className="lnk">{c}</Link> })}</span>
          </label>
        </div>
      )}
      <div className="mt8">
        {d.documents.map((x) => {
          const canUpload = open && x.status !== 'APPROVED';
          return (
            <div key={x.id} className="docrow">
              <div>
                <div className="nm">{x.name}{x.requirement === 'OPTIONAL' && <> <span className="badge" style={{ fontSize: 10.5 }}>{t('optional')}</span></>}</div>
                {x.guide && <div className="xs muted">{x.guide}</div>}
                {x.hasForm && <button type="button" className="lnk xs" onClick={() => void view(P.myDossierFormUrl(d.id, x.id))}><Download className="i" aria-hidden /> {t('form')}</button>}
                {x.status === 'NEEDS_FIX' && x.feedback && <div className="xs" style={{ color: 'var(--danger)' }}>{t('nkoSays', { text: x.feedback })}</div>}
              </div>
              <div><span className={`badge ${DOC_TONE[x.status]}`}>{t(`docStatus.${x.status}`)}</span></div>
              <div className="files">
                {x.files.length ? x.files.map((f) => (
                  <div key={f.id}>{f.fileName} <button type="button" className="lnk xs" onClick={() => void view(P.myDossierFileUrl(d.id, f.id))}><Eye className="i" aria-hidden /> {t('view')}</button></div>
                )) : '—'}
              </div>
              <div className="acts">
                {canUpload && (
                  <label className={cn('btn btn-xs', x.status === 'MISSING' || x.status === 'NEEDS_FIX' ? 'btn-primary' : 'btn-out')}
                    style={{ cursor: 'pointer', ...(!consented || busy === x.id ? { opacity: 0.45, pointerEvents: 'none' } : {}) }} aria-disabled={!consented}>
                    <Upload className="i" aria-hidden /> {x.status === 'MISSING' ? t('upload') : t('reupload')}
                    <input className="filein" type="file" accept={DOSSIER_FILE_ALLOWED_TYPES.join(',')} disabled={!consented || busy === x.id}
                      onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(x, f); }} />
                  </label>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
