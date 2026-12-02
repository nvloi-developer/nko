'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { navHistory, type NavEntry } from '../application/nav-history';

function labelKey(prev: NavEntry | null): { key: 'backFinder' | 'backFav' | 'backCmp' | 'backHome' | 'backSchool'; name?: string } {
  if (!prev) return { key: 'backFinder' };
  const p = prev.path.split('?')[0];
  if (p === ROUTES.home) return { key: 'backHome' };
  if (p === ROUTES.favorites) return { key: 'backFav' };
  if (p === ROUTES.compare) return { key: 'backCmp' };
  if (p.startsWith(`${ROUTES.schools}/`)) return { key: 'backSchool', name: prev.title };
  return { key: 'backFinder' };
}

/** "Quay lại …" — returns to the exact previous state (filters live in the URL); from outside → School finder. */
export function BackButton({ variant }: { variant: 'hero' | 'bar' }) {
  const t = useTranslations('schoolDetail');
  const router = useRouter();
  const [prev, setPrev] = useState<NavEntry | null>(null);
  useEffect(() => setPrev(navHistory.previous()), []);
  const { key, name } = labelKey(prev);
  const label = key === 'backSchool' ? t('backSchool', { name: name ?? '' }) : t(key);
  const go = () => (prev ? router.back() : router.push(ROUTES.schools));
  if (variant === 'bar') return <button type="button" className="dback" title={label} aria-label={label} onClick={go}><ArrowLeft className="i" aria-hidden /></button>;
  return <button type="button" className="hero-back" onClick={go}><ArrowLeft className="i" aria-hidden /> {label}</button>;
}
