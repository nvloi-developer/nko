'use client';
import { useTranslations } from 'next-intl';
import { Bookmark } from 'lucide-react';
import { useSavedPosts } from '../application/saved-posts-provider';

/** Bookmark toggle (cards + article rail). `variant="label"` shows text next to the icon. */
export function SavePostButton({ postId, variant = 'icon' }: { postId: string; variant?: 'icon' | 'label' }) {
  const t = useTranslations('posts');
  const { isSaved, toggle } = useSavedPosts();
  const on = isSaved(postId);
  if (variant === 'label') {
    return (
      <button type="button" className={`btn btn-out btn-xs ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => void toggle(postId)}>
        <Bookmark className="i" aria-hidden style={on ? { fill: 'currentColor' } : undefined} /> {on ? t('savedLabel') : t('save')}
      </button>
    );
  }
  return (
    <button type="button" className={`savebtn ${on ? 'on' : ''}`} aria-pressed={on} aria-label={on ? t('unsave') : t('save')}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); void toggle(postId); }}>
      <Bookmark className="i" aria-hidden />
    </button>
  );
}
