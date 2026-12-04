'use client';
import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, Upload } from 'lucide-react';
import { openSignedLink, uploadPrivateFile } from '@/shared/api/private-upload';
import { useErrorMessage } from '@/shared/api/use-error-message';
import { API_ROUTES } from '@/shared/constants/api-routes';
import { STUDY_LEVELS, TRACKS, type DocumentRequirement, type StudyLevel, type Track } from '@/shared/constants/enums';
import { DOCUMENT_FORM_ALLOWED_TYPES, DOSSIER_FILE_MAX_BYTES } from '@/shared/constants/limits';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Skeleton } from '@/shared/ui/states';
import { useToast } from '@/shared/ui/toast';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import { PageHeader } from '@/features/admin/shared/ui/page-header';
import { PageTabs } from '@/features/admin/shared/ui/work-list';
import type { DocumentTypeRow } from '../domain/dossier-admin';
import { configRepository, documentMatrixKey, type RequirementRule } from '../infrastructure/config.repository';
import { documentTypesKey } from '../infrastructure/dossier.repository';

const A = API_ROUTES.admin;
type LibTab = 'types' | 'sets';
const COMBOS: [Track, StudyLevel][] = TRACKS.flatMap((tr) => STUDY_LEVELS.map((lv) => [tr, lv] as [Track, StudyLevel]));
const cellKey = (tr: Track, lv: StudyLevel, typeId: string) => `${tr}|${lv}|${typeId}`;
const allTypesKey = [...documentTypesKey, 'all'] as const;

/** /admin/document-library (super admin): document types with guide + blank form, and the track × level requirement matrix. */
export function DocumentLibraryView() {
  const t = useTranslations('admin');
  const te = useTranslations('enums');
  const toast = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState<LibTab>('types');
  const [editing, setEditing] = useState<DocumentTypeRow | 'new' | null>(null);
  const types = useQuery({ queryKey: allTypesKey, queryFn: configRepository.types });
  const matrix = useQuery({ queryKey: documentMatrixKey, queryFn: configRepository.matrix, enabled: tab === 'sets' });

  const server = useMemo(() => new Map((matrix.data ?? []).map((r) => [cellKey(r.track, r.studyLevel, r.documentTypeId), r.requirement])), [matrix.data]);
  const [draft, setDraft] = useState<Map<string, DocumentRequirement> | null>(null);
  const cells = draft ?? server;
  const saveSets = useAdminMutation(() => configRepository.saveMatrix(toRules(cells)), {
    invalidate: [documentMatrixKey, documentTypesKey], success: t('documentLibrary.setsSaved'), onSuccess: () => setDraft(null),
  });

  const cycle = (k: string) => {
    const next = new Map(cells);
    const v = next.get(k);
    if (!v) next.set(k, 'REQUIRED');
    else if (v === 'REQUIRED') next.set(k, 'OPTIONAL');
    else next.delete(k);
    setDraft(next);
  };
  const rows = (types.data ?? []).filter((x) => x.isActive || COMBOS.some(([tr, lv]) => cells.has(cellKey(tr, lv, x.id))));
  const openForm = async (id: string) => { if (!(await openSignedLink(A.documentTypeFormUrl(id)))) toast.show(t('dossiers.fileOpenFail'), 'error'); };

  return (
    <>
      <PageHeader title={t('documentLibrary.title')} crumb={t('documentLibrary.crumb')} actions={tab === 'types'
        ? <Button size="sm" onClick={() => setEditing('new')}><Plus className="i" aria-hidden /> {t('documentLibrary.addType')}</Button>
        : <>{draft && <span className="small muted">{t('documentLibrary.unsaved')}</span>}<Button size="sm" disabled={!draft} loading={saveSets.isPending} onClick={() => saveSets.mutate(undefined)}>{t('documentLibrary.saveSets')}</Button></>} />
      <PageTabs label={t('documentLibrary.title')} value={tab} onChange={setTab}
        items={[{ key: 'types', label: t('documentLibrary.tabTypes') }, { key: 'sets', label: t('documentLibrary.tabSets') }]} />

      {tab === 'types' && (
        <div className="card">
          {!types.data ? <Skeleton style={{ height: 320 }} /> : (
            <div className="tscroll" style={{ border: 'none', borderRadius: 0 }}>
              <table className="t">
                <thead><tr><th>{t('documentLibrary.colType')}</th><th>{t('documentLibrary.colGuide')}</th><th>{t('documentLibrary.colForm')}</th><th>{t('documentLibrary.colUsed')}</th><th /></tr></thead>
                <tbody>
                  {types.data.map((x) => (
                    <tr key={x.id} style={x.isActive ? undefined : { opacity: 0.55 }}>
                      <td><b>{x.name}</b>{!x.isActive && <> <span className="badge" style={{ fontSize: 10.5 }}>{t('documentLibrary.inactive')}</span></>}</td>
                      <td className="small muted">{x.guide ?? '—'}</td>
                      <td className="small">{x.hasForm
                        ? <button type="button" className="lnk" onClick={() => void openForm(x.id)}><FileText className="i" aria-hidden /> {x.formFileName}</button>
                        : <span className="muted">—</span>}</td>
                      <td className="small nowrap">{t('documentLibrary.usedSets', { n: x.usedInSets })}</td>
                      <td><button type="button" className="lnk xs" onClick={() => setEditing(x)}>{t('common.edit')}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'sets' && (
        <>
          <div className="note-in" style={{ marginBottom: 12 }}>{t.rich('documentLibrary.setsIntro', { b: (c) => <b>{c}</b> })}</div>
          <div className="card">
            {!types.data || !matrix.data ? <Skeleton style={{ height: 320 }} /> : (
              <div className="tscroll" style={{ border: 'none', borderRadius: 0 }}>
                <table className="mx">
                  <thead><tr><th>{t('documentLibrary.colDoc')}</th>{COMBOS.map(([tr, lv]) => <th key={`${tr}|${lv}`}>{te(`track.${tr}`)}<br />{te(`studyLevel.${lv}`)}</th>)}</tr></thead>
                  <tbody>
                    {rows.map((x) => (
                      <tr key={x.id}>
                        <td>{x.name}</td>
                        {COMBOS.map(([tr, lv]) => {
                          const k = cellKey(tr, lv, x.id);
                          const v = cells.get(k);
                          const label = `${x.name} · ${te(`track.${tr}`)} · ${te(`studyLevel.${lv}`)}: ${t(v === 'REQUIRED' ? 'documentLibrary.req' : v === 'OPTIONAL' ? 'documentLibrary.opt' : 'documentLibrary.none')}`;
                          return (
                            <td key={k} className="c" role="button" tabIndex={0} aria-label={label} title={label} onClick={() => cycle(k)}
                              onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cycle(k); } }}>
                              {v === 'REQUIRED' ? <b className="req">●</b> : v === 'OPTIONAL' ? <b className="opt">○</b> : <span className="muted">·</span>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                    <tr>
                      <td className="small muted">{t('documentLibrary.total')}</td>
                      {COMBOS.map(([tr, lv]) => <td key={`${tr}|${lv}`} className="small bold">{rows.filter((x) => cells.get(cellKey(tr, lv, x.id)) === 'REQUIRED').length}</td>)}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {editing && <TypeDialog row={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => void qc.invalidateQueries({ queryKey: documentTypesKey })} />}
    </>
  );
}

function toRules(cells: Map<string, DocumentRequirement>): RequirementRule[] {
  return [...cells].map(([k, requirement]) => {
    const [track, studyLevel, documentTypeId] = k.split('|') as [Track, StudyLevel, string];
    return { track, studyLevel, documentTypeId, requirement };
  });
}

/** Create / edit a document type. The blank form uploads to private storage once the type exists. */
function TypeDialog({ row, onClose, onSaved }: { row: DocumentTypeRow | null; onClose: () => void; onSaved: () => void }) {
  const t = useTranslations('admin');
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [name, setName] = useState(row?.name ?? '');
  const [guide, setGuide] = useState(row?.guide ?? '');
  const [active, setActive] = useState(row?.isActive ?? true);
  const [file, setFile] = useState<File | null>(null);
  const [removeForm, setRemoveForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      let id = row?.id;
      if (!id) id = (await configRepository.createType({ name: name.trim(), guide: guide.trim() || null })).id;
      else await configRepository.updateType(id, { name: name.trim(), guide: guide.trim() || null, isActive: active });
      if (file) {
        const r = await uploadPrivateFile(file, { maxBytes: DOSSIER_FILE_MAX_BYTES, types: DOCUMENT_FORM_ALLOWED_TYPES },
          { sign: A.documentTypeFormUpload(id), confirm: A.documentTypeForm(id), confirmMethod: 'PUT', nameOnly: true });
        if ('error' in r) toast.show(t(r.error === 'tooBig' ? 'dossiers.fileTooBig' : r.error === 'badType' ? 'documentLibrary.formBadType' : 'dossiers.uploadFailed'), 'error');
      } else if (removeForm && row?.hasForm) {
        await configRepository.removeForm(id);
      }
      toast.show(t('documentLibrary.saved'), 'success');
      onSaved();
      onClose();
    } catch (e) {
      toast.show(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  const formName = file?.name ?? (row?.hasForm && !removeForm ? row.formFileName : null);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title={t(row ? 'documentLibrary.editTitle' : 'documentLibrary.newTitle')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" loading={saving} disabled={!name.trim()} onClick={() => void save()}>{t('common.save')}</Button></>}>
      <div className="field"><label htmlFor="dt-n">{t('documentLibrary.fName')}</label><input className="inp" id="dt-n" maxLength={200} value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="field"><label htmlFor="dt-g">{t('documentLibrary.fGuide')}</label><textarea className="inp" id="dt-g" rows={3} maxLength={1000} value={guide} onChange={(e) => setGuide(e.target.value)} /></div>
      <div className="field">
        <span className="lbl">{t('documentLibrary.fForm')}</span>
        {formName ? (
          <div className="row" style={{ gap: 8 }}>
            <FileText className="i" aria-hidden /><span className="small">{formName}</span>
            <button type="button" className="lnk xs" style={{ color: 'var(--danger)' }} onClick={() => { setFile(null); setRemoveForm(true); }}>{t('documentLibrary.fRemove')}</button>
          </div>
        ) : (
          <label className="btn btn-out btn-xs" style={{ cursor: 'pointer' }}>
            <Upload className="i" aria-hidden /> {t('documentLibrary.fFormPick')}
            <input className="filein" type="file" accept=".pdf,.doc,.docx" onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              if (!(DOCUMENT_FORM_ALLOWED_TYPES as readonly string[]).includes(f.type)) return toast.show(t('documentLibrary.formBadType'), 'error');
              if (f.size > DOSSIER_FILE_MAX_BYTES) return toast.show(t('dossiers.fileTooBig'), 'error');
              setFile(f);
            }} />
          </label>
        )}
      </div>
      {row && <label className="check"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> {t('documentLibrary.fActive')}</label>}
    </Dialog>
  );
}
