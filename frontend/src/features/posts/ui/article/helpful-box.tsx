'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { postBrowserRepository } from '../../infrastructure/post.browser-repository';

const REASONS = ['missing', 'unclear', 'outdated'] as const;

/** "Bài này có hữu ích?" — anonymous; "Chưa" asks one reason. */
export function HelpfulBox({ postId }: { postId: string }) {
  const t = useTranslations('posts');
  const [state, setState] = useState<'ask' | 'reason' | 'done'>('ask');
  const send = (helpful: boolean, reason?: string) => { void postBrowserRepository.feedback(postId, helpful, reason).catch(() => undefined); };
  return (
    <div className="helpful" aria-live="polite">
      {state === 'ask' && (
        <>
          <b>{t('helpfulQ')}</b>
          <button type="button" className="btn btn-out btn-sm" onClick={() => { send(true); setState('done'); }}><ThumbsUp className="i" aria-hidden /> {t('yes')}</button>
          <button type="button" className="btn btn-out btn-sm" onClick={() => setState('reason')}><ThumbsDown className="i" aria-hidden /> {t('notYet')}</button>
        </>
      )}
      {state === 'reason' && (
        <>
          <b>{t('helpfulWhy')}</b>
          {REASONS.map((r) => <button key={r} type="button" className="chip" onClick={() => { send(false, t(`reasons.${r}`)); setState('done'); }}>{t(`reasons.${r}`)}</button>)}
        </>
      )}
      {state === 'done' && <b>{t('helpfulThanks')}</b>}
    </div>
  );
}
