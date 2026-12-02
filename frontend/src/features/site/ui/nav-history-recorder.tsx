'use client';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePathname } from '@/i18n/navigation';
import { navHistory } from '../application/nav-history';

export function NavHistoryRecorder() {
  const path = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    const qs = search.toString();
    // wait a tick so <title> reflects the new page
    const id = setTimeout(() => navHistory.record(`${path}${qs ? `?${qs}` : ''}`, document.title.split(' | ')[0] ?? ''), 50);
    return () => clearTimeout(id);
  }, [path, search]);
  return null;
}
