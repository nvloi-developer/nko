'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { navHistory, type NavEntry } from '@/features/site/application/nav-history';

/** "Quay lại …": back to the exact previous page (list filters + scroll) when there is one, else the Cẩm nang list. */
export function PostBackButton() {
  const t = useTranslations('posts');
  const router = useRouter();
  const [prev, setPrev] = useState<NavEntry | null>(null);
  useEffect(() => setPrev(navHistory.previous()), []);
  const p = prev?.path.split('?')[0] ?? '';
  const label = !prev || p === ROUTES.posts ? t('back') : p === ROUTES.home ? t('backHome') : t('backPrev');
  return (
    <button type="button" className="backlink" onClick={() => (prev ? router.back() : router.push(ROUTES.posts))}>
      <ArrowLeft className="i" aria-hidden /> {label}
    </button>
  );
}
