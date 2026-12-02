'use client';
import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { useTranslations } from 'next-intl';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle() {
  const t = useTranslations('theme');
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === 'dark';
  const label = dark ? t('light') : t('dark');
  return (
    <button type="button" className="icon-btn" title={label} aria-label={label} onClick={() => setTheme(dark ? 'light' : 'dark')}>
      {dark ? <Sun className="i" aria-hidden /> : <Moon className="i" aria-hidden />}
    </button>
  );
}
