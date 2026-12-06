'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Archive, CalendarClock, Check, Eye, Pin, Plus, RotateCcw, Send, Trash2, X } from 'lucide-react';
import type { Locale } from '@/shared/config/i18n';
import { POST_STAGES } from '@/shared/constants/enums';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { useAdminSession } from '@/features/admin/shared/application/admin-session-provider';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import type { SchoolOption } from '@/features/admin/shared/infrastructure/sales-options';
import { ConfirmDialog } from '@/features/admin/shared/ui/confirm-dialog';
import { ImageField } from '@/features/admin/shared/ui/image-field';
import { TranslationTabs } from '@/features/admin/shared/ui/translation-tabs';
import {
  categoryName, editState, isLocked, makePrimary, missingTranslations, readyErrors, slugify, statusBadge, toForm, toggleStage, toPayload,
  workingContent, workingNote, type AdminPost, type PostCategory, type PostForm, type SaveIntent, type TranslationForm,
} from '../domain/post-admin';
import { postKeys, postRepository } from '../infrastructure/post.repository';
import { SchoolPicker } from './editor/block-dialog';
import { RichEditor } from './editor/rich-editor';
import { PostPreview } from './post-preview';
import { ScheduleDialog } from './workflow-dialogs';

const TITLE_SEO = 70;
const SUMMARY_SEO = 160;
const RELATED_MAX = 10;

/** Article editor (mockup v3 "Viết bài"): VI required, KO/EN optional, Tiptap body, workflow buttons by role. */
export function PostEditor({ post, categories, schools, isSuper }: { post: AdminPost | null; categories: PostCategory[]; schools: SchoolOption[]; isSuper: boolean }) {
  const t = useTranslations('admin');
  const tp = useTranslations('posts');
  const router = useRouter();
  const { session, can } = useAdminSession();
  const [form, setForm] = useState<PostForm>(() => toForm(post ? workingContent(post) : null, categories[0]?.id ?? ''));
  const [lang, setLang] = useState<Locale>('vi');
  const [dirty, setDirty] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [modal, setModal] = useState<'schedule' | 'preview' | 'schools' | 'delete' | 'discard' | null>(null);
  const locked = post ? isLocked(post, isSuper) : null;
  const readOnly = !!locked || (post ? !can('post:update') : !can('post:create'));
  const state = post ? editState(post) : 'DRAFT';
  const badge = statusBadge(state);
  const note = post ? workingNote(post) : null;
  const names = new Map(schools.map((s) => [s.id, s.name]));
  const tr = form.tr[lang];
  const errors = showErrors ? readyErrors(form) : [];
  const errFor = (l: Locale, f: 'title' | 'summary' | 'body') => errors.some((e) => e.locale === l && e.field === f);

  const patch = (p: Partial<PostForm>) => { setForm((f) => ({ ...f, ...p })); setDirty(true); };
  const patchTr = (p: Partial<TranslationForm>) => { setForm((f) => ({ ...f, tr: { ...f.tr, [lang]: { ...f.tr[lang], ...p } } })); setDirty(true); };

  const invalidate = [postKeys.all];
  const saveMsg: Record<SaveIntent, string> = { draft: t('posts.savedDraft'), submit: t('posts.submitted'), publish: t('posts.published'), schedule: t('posts.scheduled') };
  const save = useAdminMutation(async ({ intent, at }: { intent: SaveIntent; at?: Date }) => {
    const body = toPayload(form, intent, at);
    return post ? postRepository.update(post.id, body) : postRepository.create(body);
  }, {
    success: (_r, v) => saveMsg[v.intent], invalidate,
    onSuccess: (r) => { setDirty(false); setModal(null); if (!post) router.replace(ADMIN_ROUTES.post(r.id)); },
  });
  const run = (intent: SaveIntent, at?: Date) => {
    if (intent !== 'draft' && readyErrors(form).length) { setShowErrors(true); const first = readyErrors(form)[0]; setLang(first.locale); return; }
    save.mutate({ intent, at });
  };
  const action = useAdminMutation((fn: () => Promise<unknown>) => fn(), { success: t('common.saved'), invalidate });
  const remove = useAdminMutation(() => postRepository.remove(post!.id), { success: t('common.deleted'), invalidate, onSuccess: () => router.replace(ADMIN_ROUTES.posts) });
  const discard = useAdminMutation(() => postRepository.discardRevision(post!.id), { success: t('posts.discarded'), invalidate, onSuccess: () => setModal(null) });

  const authorName = post?.author.name ?? session?.fullName ?? '';
  const viTitle = form.tr.vi.title.trim();
  const slugShown = form.slug.trim() || slugify(viTitle);
  const busy = save.isPending || action.isPending;
  const canDelete = post && can('post:delete') && (isSuper || post.status === 'DRAFT' || post.status === 'RETURNED');

  return (
    <>
      <Link href={ADMIN_ROUTES.posts} className="backlink"><ArrowLeft className="i" aria-hidden /> {t('posts.backList')}</Link>
      <div className="dtop">
        <div>
          <h1 style={{ fontSize: 26 }}>{post ? t('posts.editT') : t('posts.newT')}</h1>
          <div className="small muted">{t('posts.byline', { name: authorName })}</div>
        </div>
        <span className={`badge ${badge.tone}`}>{t(`posts.status.${badge.key}`)}</span>
      </div>

      {note && state.endsWith('RETURNED') && <div className="bad-in mt16"><b>{t('posts.returnedBy')}</b> {note}</div>}
      {post?.status === 'PUBLISHED' && !locked && <div className="note-in mt16">{isSuper ? t('posts.liveNoteSuper') : t('posts.liveNote')}</div>}
      {locked === 'inReview' && <div className="warn-in mt16">{t('posts.lockedReview')}</div>}
      {locked === 'archived' && <div className="warn-in mt16">{t('posts.lockedArchived')}</div>}
      {state.endsWith('SCHEDULED') && (post?.revision?.scheduledAt ?? post?.scheduledAt) && (
        <div className="note-in mt16 row between wrapf" style={{ gap: 8 }}>
          <span><CalendarClock className="i" aria-hidden /> {t('posts.scheduledFor', { at: formatDateTime((post?.revision?.scheduledAt ?? post?.scheduledAt)!) })}</span>
          {isSuper && <Button variant="outline" size="xs" loading={action.isPending} onClick={() => action.mutate(() => postRepository.unschedule(post!.id))}>{t('posts.unschedule')}</Button>}
        </div>
      )}
      {showErrors && errors.length > 0 && <div className="bad-in mt16" role="alert">{t('posts.notReady')}</div>}

      <div className="edgrid mt16">
        <div className="card" style={{ padding: 18, minWidth: 0 }}>
          <TranslationTabs value={lang} onChange={setLang} missing={missingTranslations(form)} invalid={[...new Set(errors.map((e) => e.locale))]} />
          {lang !== 'vi' && <div className="note-in" style={{ margin: '12px 0' }}>{t('posts.optionalLang', { lang: t(`common.langTab.${lang}`) })}</div>}
          <Field label={t('posts.fTitle')} required={lang === 'vi'} error={errFor(lang, 'title') ? t('posts.errTitle') : undefined}
            hint={<span className={tr.title.length > TITLE_SEO ? 'bad' : undefined}>{t('posts.titleCount', { n: tr.title.length, max: TITLE_SEO })}</span>}>
            <input className="inp" maxLength={160} value={tr.title} readOnly={readOnly} onChange={(e) => patchTr({ title: e.target.value })} />
          </Field>
          <Field label={t('posts.fSummary')} error={errFor(lang, 'summary') ? t('posts.errSummary') : undefined}
            hint={<span className={tr.summary.length > SUMMARY_SEO ? 'bad' : undefined}>{tr.summary.length}/{SUMMARY_SEO}</span>}>
            <textarea className="inp" rows={2} maxLength={300} value={tr.summary} readOnly={readOnly} onChange={(e) => patchTr({ summary: e.target.value })} />
          </Field>
          <div className="field qa-inputs">
            <label>{t('posts.fQuick')}</label>
            {tr.quickAnswers.map((q, i) => (
              <input key={i} className="inp" maxLength={200} placeholder={t('posts.quickN', { n: i + 1 })} aria-label={t('posts.quickN', { n: i + 1 })} value={q} readOnly={readOnly}
                onChange={(e) => patchTr({ quickAnswers: tr.quickAnswers.map((x, j) => (j === i ? e.target.value : x)) as TranslationForm['quickAnswers'] })} />
            ))}
          </div>
          <div className="field">
            <label>{t('posts.fBody')}</label>
            <RichEditor key={lang} value={tr.body} onChange={(body) => patchTr({ body })} schools={schools} readOnly={readOnly} label={t('posts.fBody')} />
            {errFor(lang, 'body') && <div className="err" role="alert">{t('posts.errBody')}</div>}
            <div className="xs muted mt8">{t('posts.bodyHint')}</div>
          </div>
          <div className="sect">{t('posts.google')}</div>
          <div className="gprev" aria-label={t('posts.google')}>
            <div className="u">nko.vn › cam-nang › {slugShown || '…'}</div>
            <div className="t">{(tr.title || viTitle || t('posts.fTitle')).slice(0, TITLE_SEO)}</div>
            <div className="d">{(tr.summary || t('posts.summaryPh')).slice(0, SUMMARY_SEO)}</div>
          </div>
        </div>

        <div className="edside">
          <div className="card" style={{ padding: 16 }}>
            <b style={{ color: 'var(--heading)' }}>{t('posts.publish')}</b>
            <p className="xs muted" style={{ margin: '4px 0 12px' }}>{isSuper ? t('posts.publishSuper') : t('posts.publishAdmin')}</p>
            {!readOnly && (
              <>
                <div className="row wrapf" style={{ gap: 8 }}>
                  <Button variant="outline" size="sm" loading={save.isPending && save.variables?.intent === 'draft'} disabled={busy} onClick={() => run('draft')}>{t('posts.saveDraft')}</Button>
                  <Button variant="outline" size="sm" onClick={() => setModal('preview')}><Eye className="i" aria-hidden /> {t('posts.preview')}</Button>
                </div>
                {isSuper ? (
                  <>
                    <Button size="sm" className="mt8" block disabled={busy} loading={save.isPending && save.variables?.intent === 'publish'} onClick={() => run('publish')}><Check className="i" aria-hidden /> {t('posts.publishNow')}</Button>
                    <Button variant="outline" size="sm" className="mt8" block disabled={busy} onClick={() => (readyErrors(form).length ? run('schedule') : setModal('schedule'))}><CalendarClock className="i" aria-hidden /> {t('posts.schedule')}</Button>
                  </>
                ) : (
                  <Button size="sm" className="mt8" block disabled={busy} loading={save.isPending && save.variables?.intent === 'submit'} onClick={() => run('submit')}><Send className="i" aria-hidden /> {t('posts.submit')}</Button>
                )}
                {dirty && <p className="xs muted mt8">{t('posts.unsaved')}</p>}
              </>
            )}
            {readOnly && <Button variant="outline" size="sm" onClick={() => setModal('preview')}><Eye className="i" aria-hidden /> {t('posts.preview')}</Button>}
            {post?.revision && !locked && (
              <Button variant="outline" size="xs" className="mt8" onClick={() => setModal('discard')}><RotateCcw className="i" aria-hidden /> {t('posts.discardRevision')}</Button>
            )}
            {post && isSuper && (
              <div className="row wrapf mt8" style={{ gap: 6 }}>
                {post.status === 'PUBLISHED' && <Button variant="outline" size="xs" disabled={action.isPending} onClick={() => action.mutate(() => postRepository.pin(post.id, !post.isPinned))}><Pin className="i" aria-hidden /> {post.isPinned ? t('posts.unpin') : t('posts.pin')}</Button>}
                {post.status === 'PUBLISHED' && <Button variant="outline" size="xs" disabled={action.isPending} onClick={() => action.mutate(() => postRepository.archive(post.id))}><Archive className="i" aria-hidden /> {t('posts.archive')}</Button>}
                {post.status === 'ARCHIVED' && <Button variant="outline" size="xs" disabled={action.isPending} onClick={() => action.mutate(() => postRepository.restore(post.id))}><RotateCcw className="i" aria-hidden /> {t('posts.restore')}</Button>}
              </div>
            )}
            {canDelete && <Button variant="outline" size="xs" className="mt8" style={{ color: 'var(--danger)' }} onClick={() => setModal('delete')}><Trash2 className="i" aria-hidden /> {t('posts.delete')}</Button>}
            {post?.isPinned && post.status === 'PUBLISHED' && <p className="xs muted mt8">{t('posts.pinnedHint')}</p>}
          </div>

          <div className="card" style={{ padding: 16 }}>
            <b style={{ color: 'var(--heading)' }}>{t('posts.classify')}</b>
            <div className="field mt8">
              <label>{t('posts.fStages')} <span className="muted" style={{ textTransform: 'none', letterSpacing: 0 }}>{t('posts.fStagesHint')}</span></label>
              <label className="check" style={{ margin: '4px 0 8px' }}>
                <input type="checkbox" checked={!form.stages.length} disabled={readOnly} onChange={() => patch({ stages: [] })} /> <span><b>{t('posts.general')}</b>{t('posts.generalD')}</span>
              </label>
              {POST_STAGES.map((s) => {
                const on = form.stages.includes(s);
                const primary = on && form.stages[0] === s;
                return (
                  <label key={s} className="check" style={{ margin: '2px 0' }}>
                    <input type="checkbox" checked={on} disabled={readOnly} onChange={() => patch({ stages: toggleStage(form.stages, s) })} />{' '}
                    <span>{s}. {tp(`stages.${s}`)}
                      {primary && form.stages.length > 1 && <b className="xs" style={{ color: 'var(--brand)' }}> {t('posts.primary')}</b>}
                      {on && !primary && !readOnly && <button type="button" className="linkbtn xs" style={{ marginLeft: 6 }} onClick={(e) => { e.preventDefault(); patch({ stages: makePrimary(form.stages, s) }); }}>{t('posts.makePrimary')}</button>}
                    </span>
                  </label>
                );
              })}
              <p className="xs muted" style={{ marginTop: 6 }}>{t('posts.primaryHint')}</p>
            </div>
            <Field label={t('posts.colCategory')} required>
              <select className="inp" value={form.categoryId} disabled={readOnly} onChange={(e) => patch({ categoryId: e.target.value })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{categoryName(c)}</option>)}
              </select>
            </Field>
          </div>

          <div className="card" style={{ padding: 16 }}>
            <ImageField label={t('posts.cover')} value={form.coverUrl} onChange={(coverUrl) => patch({ coverUrl })} disabled={readOnly} />
            <p className="xs muted mt8">{t('posts.coverHint')}</p>
          </div>

          <div className="card" style={{ padding: 16 }}>
            <b style={{ color: 'var(--heading)' }}>{t('posts.related')}</b>
            <p className="xs muted" style={{ margin: '4px 0 8px' }}>{t('posts.relatedHint')}</p>
            <div className="chips" style={{ margin: '0 0 8px' }}>
              {form.schoolIds.length ? form.schoolIds.map((id) => (
                <span key={id} className="chip on">{names.get(id) ?? '…'}{!readOnly && <button type="button" className="x" aria-label={t('posts.unpick', { name: names.get(id) ?? '' })} onClick={() => patch({ schoolIds: form.schoolIds.filter((x) => x !== id) })}><X className="i" style={{ width: 12, height: 12 }} /></button>}</span>
              )) : <span className="xs muted">{t('posts.noSchools')}</span>}
            </div>
            {!readOnly && <Button variant="outline" size="xs" onClick={() => setModal('schools')}><Plus className="i" aria-hidden /> {t('posts.pickSchools')}</Button>}
          </div>

          <div className="card" style={{ padding: 16 }}>
            <b style={{ color: 'var(--heading)' }}>{t('posts.slug')}</b>
            <Field className="mt8" label="nko.vn/cam-nang/" hint={!form.slug.trim() && viTitle ? t('posts.slugAuto', { slug: slugShown }) : undefined}>
              <input className="inp" maxLength={120} value={form.slug} readOnly={readOnly} placeholder={slugShown} onChange={(e) => patch({ slug: e.target.value })} onBlur={() => form.slug.trim() && patch({ slug: slugify(form.slug) })} />
            </Field>
          </div>
        </div>
      </div>

      {modal === 'schedule' && <ScheduleDialog confirmLabel={t('posts.scheduleConfirm')} loading={save.isPending} onClose={() => setModal(null)} onConfirm={(at) => run('schedule', at)} />}
      {modal === 'schools' && <SchoolsDialog schools={schools} value={form.schoolIds} onClose={() => setModal(null)} onSave={(schoolIds) => { patch({ schoolIds }); setModal(null); }} />}
      {modal === 'preview' && (
        <Dialog open onOpenChange={(v) => !v && setModal(null)} title={t('posts.preview')} closeLabel={t('common.close')} className="wide"
          footer={<Button variant="outline" size="sm" onClick={() => setModal(null)}>{t('common.close')}</Button>}>
          <div className="prevframe">
            <PostPreview title={tr.title || viTitle} category={categoryName(categories.find((c) => c.id === form.categoryId) ?? { code: '', translations: [] }, lang)} author={authorName}
              minutes={0} quickAnswers={tr.quickAnswers.filter((q) => q.trim())} body={tr.body} schoolName={(id) => names.get(id) ?? '…'} />
          </div>
        </Dialog>
      )}
      <ConfirmDialog open={modal === 'delete'} onOpenChange={(v) => !v && setModal(null)} title={t('posts.deleteT')} description={t('posts.deleteD')} loading={remove.isPending} onConfirm={() => remove.mutate(undefined)} />
      <ConfirmDialog open={modal === 'discard'} onOpenChange={(v) => !v && setModal(null)} title={t('posts.discardT')} description={t('posts.discardD')} confirmLabel={t('posts.discardRevision')} loading={discard.isPending} onConfirm={() => discard.mutate(undefined)} />
    </>
  );
}

function SchoolsDialog({ schools, value, onClose, onSave }: { schools: SchoolOption[]; value: string[]; onClose: () => void; onSave: (v: string[]) => void }) {
  const t = useTranslations('admin');
  const [v, setV] = useState(value);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={t('posts.pickSchools')} closeLabel={t('common.close')}
      footer={<><Button variant="outline" size="sm" onClick={onClose}>{t('common.cancel')}</Button><Button size="sm" onClick={() => onSave(v)}>{t('posts.done')}</Button></>}>
      <SchoolPicker schools={schools} value={v} onChange={setV} max={RELATED_MAX} />
    </Dialog>
  );
}
