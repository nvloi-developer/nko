'use client';
import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Download, Eye, Flag, Plus, Upload } from 'lucide-react';
import { browserApi } from '@/shared/api/browser-api';
import { openSignedLink, uploadPrivateFile } from '@/shared/api/private-upload';
import { API_ROUTES } from '@/shared/constants/api-routes';
import type { DocumentRequirement, DossierDocumentStatus } from '@/shared/constants/enums';
import { DOSSIER_FILE_ALLOWED_TYPES, DOSSIER_FILE_MAX_BYTES } from '@/shared/constants/limits';
import { formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { useToast } from '@/shared/ui/toast';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { FilterChips, SearchToolbar, SectionHead, type ChipItem } from '@/features/admin/shared/ui/work-list';
import { DOC_STATUS_TONE, isClosed, type DocumentTypeRow, type DossierDetail, type DossierDocument } from '../domain/dossier-admin';
import { documentTypesKey, dossierRepository, dossiersKey } from '../infrastructure/dossier.repository';

const A = API_ROUTES.admin;
const FILTERS: { key: DossierDocumentStatus; label: 'docMissing' | 'docPending' | 'docFix' | 'docOk'; tone?: ChipItem['tone'] }[] = [
  { key: 'MISSING', label: 'docMissing' },
  { key: 'SUBMITTED', label: 'docPending', tone: 'warn' },
  { key: 'NEEDS_FIX', label: 'docFix', tone: 'hot' },
  { key: 'APPROVED', label: 'docOk', tone: 'ok' },
];

/** "Giấy tờ": snapshot of the document set; staff can view files (60 s links), upload for the student, approve or ask for a fix. */
export function DocumentsPanel({ d, initialFilter }: { d: DossierDetail; initialFilter: string }) {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const toast = useToast();
  const qc = useQueryClient();
  const { can } = useAdminSession();
  const editable = can('dossier:update') && !isClosed(d);
  const [filter, setFilter] = useState(FILTERS.some((f) => f.key === initialFilter) ? initialFilter : '');
  const [keyword, setKeyword] = useState('');
  const [fixDoc, setFixDoc] = useState<DossierDocument | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const approve = useAdminMutation((docId: string) => dossierRepository.review(d.id, docId, { approve: true }), { invalidate: [dossiersKey], success: t('dossiers.approved') });

  const chips: ChipItem[] = [
    { key: '', label: t('dossiers.docAll'), count: d.documents.length },
    ...FILTERS.map((f) => ({ key: f.key, label: t(`dossiers.${f.label}`), count: d.documents.filter((x) => x.status === f.key).length, tone: f.tone })),
  ];
  const kw = keyword.trim().toLowerCase();
  const rows = d.documents
    .map((doc, i) => ({ doc, no: i + 1 }))
    .filter(({ doc }) => (!filter || doc.status === filter) && (!kw || doc.documentType.name.toLowerCase().includes(kw)));

  const open = async (route: string) => { if (!(await openSignedLink(route))) toast.show(t('dossiers.fileOpenFail'), 'error'); };
  const upload = async (doc: DossierDocument, file: File) => {
    setBusy(doc.id);
    const r = await uploadPrivateFile(file, { maxBytes: DOSSIER_FILE_MAX_BYTES, types: DOSSIER_FILE_ALLOWED_TYPES }, { sign: A.dossierDocUploadUrl(d.id, doc.id), confirm: A.dossierDocFiles(d.id, doc.id) });
    setBusy(null);
    if ('error' in r) return toast.show(t(r.error === 'tooBig' ? 'dossiers.fileTooBig' : r.error === 'badType' ? 'dossiers.fileBadType' : 'dossiers.uploadFailed'), 'error');
    await qc.invalidateQueries({ queryKey: dossiersKey });
    toast.show(t('dossiers.uploaded'), 'success');
  };

  return (
    <div className="card panel">
      <SectionHead title={t('dossiers.docsTitle')} count={d.documents.length}
        desc={t('dossiers.docsDesc', { track: te(`track.${d.track}`), level: te(`studyLevel.${d.studyLevel}`) })} />
      <FilterChips label={t('dossiers.railDocs')} items={chips} value={filter} onChange={setFilter} />
      <SearchToolbar value={keyword} onChange={setKeyword} placeholder={t('dossiers.docSearch')}
        actions={editable ? <Button variant="outline" size="xs" onClick={() => setAdding(true)}><Plus className="i" aria-hidden /> {t('dossiers.addDoc')}</Button> : undefined} />
      <div className="tscroll" style={{ border: 'none', borderRadius: 0 }}>
        <table className="t">
          <thead><tr><th>{t('dossiers.colNo')}</th><th>{t('dossiers.colDoc')}</th><th>{t('dossiers.colDocStatus')}</th><th>{t('dossiers.colFiles')}</th>{editable && <th className="r">{t('dossiers.colActions')}</th>}</tr></thead>
          <tbody>
            {rows.length ? rows.map(({ doc, no }) => (
              <tr key={doc.id}>
                <td className="muted small">{no}</td>
                <td>
                  <b>{doc.documentType.name}</b>{doc.requirement === 'OPTIONAL' && <> <span className="badge" style={{ fontSize: 10.5 }}>{t('dossiers.optional')}</span></>}
                  {doc.documentType.formFileName && (
                    <div><button type="button" className="lnk xs" onClick={() => void open(A.documentTypeFormUrl(doc.documentType.id))}><Download className="i" aria-hidden /> {doc.documentType.formFileName}</button></div>
                  )}
                  {doc.status === 'NEEDS_FIX' && doc.feedback && <div className="due bad">{doc.feedback}</div>}
                </td>
                <td><span className={`badge ${DOC_STATUS_TONE[doc.status]}`}>{t(`docStatus.${doc.status}`)}</span></td>
                <td className="small">
                  {doc.files.length ? doc.files.map((f) => (
                    <div key={f.id}>
                      {f.fileName} <button type="button" className="lnk xs" onClick={() => void open(A.dossierFileUrl(d.id, f.id))}><Eye className="i" aria-hidden /> {t('dossiers.view')}</button>
                      <div className="xs muted">{t('dossiers.uploadedAt', { who: f.byStudent ? t('dossiers.byStudent') : (f.uploadedBy?.fullName ?? t('dossiers.system')), date: formatDateTime(f.createdAt) })}</div>
                    </div>
                  )) : <span className="muted">{t('dossiers.noFile')}</span>}
                </td>
                {editable && (
                  <td className="r">
                    <div className="iacts">
                      <UploadButton label={t('dossiers.uploadFor')} busy={busy === doc.id} onFile={(f) => void upload(doc, f)} />
                      {(doc.status === 'SUBMITTED' || doc.status === 'NEEDS_FIX') && doc.files.length > 0 && (
                        <button type="button" className="ibtn ok" title={t('dossiers.approve')} aria-label={t('dossiers.approve')} disabled={approve.isPending} onClick={() => approve.mutate(doc.id)}><Check className="i" aria-hidden /></button>
                      )}
                      {(doc.status === 'SUBMITTED' || doc.status === 'APPROVED') && (
                        <button type="button" className="ibtn" title={t('dossiers.askFix')} aria-label={t('dossiers.askFix')} onClick={() => setFixDoc(doc)}><Flag className="i" aria-hidden /></button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            )) : (
              <tr><td colSpan={editable ? 5 : 4}><div className="empty" style={{ padding: '30px 10px' }}><p className="muted">{t('dossiers.docEmpty')}</p></div></td></tr>
            )}
          </tbody>
        </table>
      </div>
      {fixDoc && <FixDialog d={d} doc={fixDoc} onClose={() => setFixDoc(null)} />}
      {adding && <AddDocumentDialog d={d} onClose={() => setAdding(false)} />}
    </div>
  );
}

function UploadButton({ label, busy, onFile }: { label: string; busy: boolean; onFile: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <label className="ibtn" title={label} aria-label={label} aria-busy={busy} style={busy ? { opacity: 0.5, pointerEvents: 'none' } : undefined}>
      <Upload className="i" aria-hidden />
      <input ref={ref} className="filein" type="file" accept={DOSSIER_FILE_ALLOWED_TYPES.join(',')}
        onChange={(e) => { const f = e.target.files?.[0]; if (ref.current) ref.current.value = ''; if (f) onFile(f); }} />
    </label>
  );
}

function FixDialog({ d, doc, onClose }: { d: DossierDetail; doc: DossierDocument; onClose: () => void }) {
  const t = useTranslations('admin');
  const toast = useToast();
  const [feedback, setFeedback] = useState(t('dossiers.fixDefault'));
  const [raiseFlag, setRaiseFlag] = useState(!d.needMore);
  const m = useAdminMutation(() => dossierRepository.review(d.id, doc.id, { approve: false, feedback: feedback.trim(), raiseFlag: raiseFlag && !d.needMore }), {
    invalidate: [dossiersKey], success: t('dossiers.fixSent'), onSuccess: onClose,
  });
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('dossiers.fixTitle')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button>
        <Button size="sm" loading={m.isPending} onClick={() => (feedback.trim() ? m.mutate(undefined) : toast.show(t('dossiers.fixMsg'), 'error'))}>{t('dossiers.fixSend')}</Button></>}>
      <p className="small">{t.rich('dossiers.fixDoc', { name: doc.documentType.name, b: (c) => <b>{c}</b> })}</p>
      <div className="field"><label htmlFor="fx-m">{t('dossiers.fixMsg')}</label>
        <textarea className="inp" id="fx-m" rows={3} maxLength={1000} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></div>
      {!d.needMore && <label className="check"><input type="checkbox" checked={raiseFlag} onChange={(e) => setRaiseFlag(e.target.checked)} /> {t('dossiers.fixFlag')}</label>}
    </Dialog>
  );
}

function AddDocumentDialog({ d, onClose }: { d: DossierDetail; onClose: () => void }) {
  const t = useTranslations('admin');
  const types = useQuery({ queryKey: documentTypesKey, queryFn: async () => (await browserApi<DocumentTypeRow[]>(A.documentTypes)).data });
  const have = new Set(d.documents.map((x) => x.documentType.id));
  const free = (types.data ?? []).filter((x) => x.isActive && !have.has(x.id));
  const [pick, setPick] = useState('');
  const [required, setRequired] = useState(false);
  const id = pick || free[0]?.id || '';
  const name = free.find((x) => x.id === id)?.name ?? '';
  const requirement: DocumentRequirement = required ? 'REQUIRED' : 'OPTIONAL';
  const m = useAdminMutation(() => dossierRepository.addDocument(d.id, id, requirement), { invalidate: [dossiersKey], success: t('dossiers.addDocDone', { name }), onSuccess: onClose });
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t('dossiers.addDocTitle')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={m.isPending} disabled={!id} onClick={() => m.mutate(undefined)}>{t('dossiers.addDoc')}</Button></>}>
      {types.isPending ? <p className="muted small">…</p> : free.length ? (
        <>
          <div className="field"><label htmlFor="ad-t">{t('dossiers.addDocPick')}</label>
            <select className="inp" id="ad-t" value={id} onChange={(e) => setPick(e.target.value)}>{free.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <label className="check"><input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} /> {t('dossiers.addDocRequired')}</label>
          <p className="xs muted mt8">{t('dossiers.addDocHint')}</p>
        </>
      ) : <p className="muted small">{t('dossiers.addDocNone')}</p>}
    </Dialog>
  );
}
