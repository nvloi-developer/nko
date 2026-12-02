'use client';
import { useTranslations } from 'next-intl';
import { Info } from 'lucide-react';
import type { AuthMessageKey } from '../application/use-auth-actions';

export function AuthAlert({ message, tone = 'danger' }: { message: AuthMessageKey | null; tone?: 'danger' | 'info' }) {
  const t = useTranslations();
  if (!message) return null;
  return <div className={`auth-alert ${tone}`} role={tone === 'danger' ? 'alert' : 'status'}><Info className="i" aria-hidden /> <span>{t(message)}</span></div>;
}
