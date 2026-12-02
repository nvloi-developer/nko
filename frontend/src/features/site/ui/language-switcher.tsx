'use client';
import { useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import * as DM from '@radix-ui/react-dropdown-menu';
import { Globe } from 'lucide-react';
import { usePathname, useRouter } from '@/i18n/navigation';
import { LOCALES, LOCALE_LABELS, LOCALE_SHORT, type Locale } from '@/shared/config/i18n';
import { useAuth } from '@/features/auth/application/auth-provider';
import { profileRepository } from '@/features/account/infrastructure/profile.repository';

/** Keeps the current page + query; signed-in students also get profiles.preferred_locale updated. */
export function LanguageSwitcher() {
  const t = useTranslations('nav');
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const { status } = useAuth();
  const [, start] = useTransition();

  const change = (next: Locale) => {
    if (next === locale) return;
    const qs = search.toString();
    start(() => router.replace(`${pathname}${qs ? `?${qs}` : ''}`, { locale: next, scroll: false }));
    if (status === 'authenticated') void profileRepository.update({ preferredLocale: next }).catch(() => undefined);
  };

  return (
    <DM.Root modal={false}>
      <DM.Trigger className="lang-btn" aria-label={t('language')}>
        <Globe className="i" aria-hidden /><span className="lbl">{LOCALE_SHORT[locale]}</span>
      </DM.Trigger>
      <DM.Portal>
        <DM.Content className="dd dd-pop" align="end" sideOffset={8}>
          <DM.RadioGroup value={locale} onValueChange={(v) => change(v as Locale)}>
            {LOCALES.map((l) => (
              <DM.RadioItem key={l} value={l} lang={l}><b style={{ width: 26 }}>{LOCALE_SHORT[l]}</b>{LOCALE_LABELS[l]}</DM.RadioItem>
            ))}
          </DM.RadioGroup>
        </DM.Content>
      </DM.Portal>
    </DM.Root>
  );
}
