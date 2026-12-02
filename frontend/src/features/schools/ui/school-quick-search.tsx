'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Search } from 'lucide-react';
import { useRouter } from '@/i18n/navigation';
import { ROUTES } from '@/shared/constants/routes';
import { Button } from '@/shared/ui/button';

/** Home quick search → /truong-nganh?keyword=… */
export function SchoolQuickSearch() {
  const t = useTranslations('home.schools');
  const router = useRouter();
  const [q, setQ] = useState('');
  return (
    <form
      className="quick-search"
      role="search"
      onSubmit={(e) => { e.preventDefault(); const k = q.trim(); router.push(k ? `${ROUTES.schools}?keyword=${encodeURIComponent(k)}` : ROUTES.schools); }}
    >
      <Search className="i" aria-hidden />
      <input name="keyword" value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('ph')} placeholder={t('ph')} />
      <Button type="submit" size="sm">{t('btn')}</Button>
    </form>
  );
}
