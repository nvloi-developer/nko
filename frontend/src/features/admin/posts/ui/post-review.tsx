'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { ArrowLeft, CalendarClock, Check, Eye, SlidersHorizontal, Undo2 } from 'lucide-react';
import { LOCALES, type Locale } from '@/shared/config/i18n';
import { formatDateTime } from '@/shared/lib/format';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/ui/button';
import { useAdminMutation } from '@/features/admin/shared/application/use-admin-mutation';
import type { SchoolOption } from '@/features/admin/shared/infrastructure/sales-options';
import { TranslationTabs } from '@/features/admin/shared/ui/translation-tabs';
import { categoryName, workingContent, type AdminPost, type PostCategory } from '../domain/post-admin';
import { postKeys, postRepository } from '../infrastructure/post.repository';
import { PostPreview } from './post-preview';
import { ReturnDialog, ScheduleDialog } from './workflow-dialogs';

/** super_admin review (mockup v3 "Duyệt bài"): preview exactly what goes live, then approve / schedule / return. */
export function PostReview({ post, categories, schools, onEdit }: { post: AdminPost; categories: PostCategory[]; schools: SchoolOption[]; onEdit: () => void }) {
  const t = useTranslations('admin');
  const tp = useTranslations('posts');
  const c = workingContent(post);
  const [lang, setLang] = useState<Locale>('vi');
  const [modal, setModal] = useState<'schedule' | 'return' | null>(null);
  const tr = c.translations.find((x) => x.locale === lang) ?? c.translations[0];
  const names = new Map(schools.map((s) => [s.id, s.name]));
  const cat = categories.find((x) => x.id === c.categoryId);
  const isRevision = post.status === 'PUBLISHED' && !!post.revision;
  const submittedAt = post.revision?.submittedAt ?? post.submittedAt;
  const invalidate = [postKeys.all];
  const approve = useAdminMutation(() => postRepository.approve(post.id), { success: t('posts.approved'), invalidate });
  const schedule = useAdminMutation((at: Date) => postRepository.schedule(post.id, at), { success: t('posts.scheduled'), invalidate, onSuccess: () => setModal(null) });
  const ret = useAdminMutation((note: string) => postRepository.returnToAuthor(post.id, note), { success: t('posts.returned'), invalidate, onSuccess: () => setModal(null) });
  const has = (l: Locale) => c.translations.some((x) => x.locale === l);

  return (
    <>
      <Link href={ADMIN_ROUTES.posts} className="backlink"><ArrowLeft className="i" aria-hidden /> {t('posts.backList')}</Link>
      <div className="revbar">
        <div className="grow">
          <b>{t('posts.waitingYou')}</b> {t('posts.sentBy', { name: post.author.name, at: submittedAt ? formatDateTime(submittedAt) : '—' })}
          {isRevision && <> {t('posts.revisionNote')}</>}
        </div>
        <Button variant="outline" size="sm" onClick={() => setModal('return')}><Undo2 className="i" aria-hidden /> {t('posts.return')}</Button>
        <Button variant="outline" size="sm" onClick={() => setModal('schedule')}><CalendarClock className="i" aria-hidden /> {t('posts.schedule')}</Button>
        <Button size="sm" loading={approve.isPending} onClick={() => approve.mutate(undefined)}><Check className="i" aria-hidden /> {t('posts.approveNow')}</Button>
      </div>
      <div className="edgrid">
        <div style={{ minWidth: 0 }}>
          <TranslationTabs value={lang} onChange={setLang} missing={LOCALES.filter((l) => l !== 'vi' && !has(l))} />
          <div className="prevframe" style={{ marginTop: 8 }}>
            <div className="bar"><Eye className="i" aria-hidden /> {t('posts.previewBar', { slug: c.slug })}</div>
            {tr && has(lang)
              ? <PostPreview title={tr.title} category={cat ? categoryName(cat, lang) : ''} author={post.author.name} minutes={tr.readingMinutes ?? 0} quickAnswers={tr.quickAnswers} body={tr.body} schoolName={(id) => names.get(id) ?? '…'} />
              : <div className="in"><p className="muted">{t('posts.noLang')}</p></div>}
          </div>
        </div>
        <div className="edside">
          <div className="card" style={{ padding: 16 }}>
            <b style={{ color: 'var(--heading)' }}>{t('posts.info')}</b>
            <dl className="kv mt8">
              <dt>{t('posts.colAuthor')}</dt><dd>{post.author.name}</dd>
              <dt>{t('posts.colStages')}</dt><dd>{c.stages.length ? c.stages.map((s) => `${s}. ${tp(`stages.${s as 1}`)}`).join(', ') : t('posts.general')}</dd>
              <dt>{t('posts.colCategory')}</dt><dd>{cat ? categoryName(cat) : '—'}</dd>
              <dt>{t('posts.languages')}</dt><dd>{LOCALES.map((l) => `${l.toUpperCase()}${has(l) ? '' : ` ${t('posts.missing')}`}`).join(' · ')}</dd>
              <dt>{t('posts.related')}</dt><dd>{c.schoolIds.length ? c.schoolIds.map((id) => names.get(id) ?? '…').join(', ') : '—'}</dd>
            </dl>
          </div>
          <div className="card" style={{ padding: 16 }}>
            <b style={{ color: 'var(--heading)' }}>{t('posts.google')}</b>
            <div className="gprev mt8">
              <div className="u">nko.vn › cam-nang › {c.slug}</div>
              <div className="t">{(c.translations[0]?.title ?? '').slice(0, 70)}</div>
              <div className="d">{(c.translations[0]?.summary ?? '').slice(0, 160)}</div>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onEdit}><SlidersHorizontal className="i" aria-hidden /> {t('posts.editBefore')}</Button>
        </div>
      </div>
      {modal === 'schedule' && <ScheduleDialog confirmLabel={t('posts.approveSchedule')} loading={schedule.isPending} onClose={() => setModal(null)} onConfirm={(at) => schedule.mutate(at)} />}
      {modal === 'return' && <ReturnDialog loading={ret.isPending} onClose={() => setModal(null)} onConfirm={(note) => ret.mutate(note)} />}
    </>
  );
}
