'use client';
import { useTranslations } from 'next-intl';
import type { SchoolFormErrors } from '../../domain/school-form';

/** Error keys are 'required' / 'invalid' (common) or a schoolForm.* key. */
export function useFieldError(errors: SchoolFormErrors) {
  const t = useTranslations('admin');
  return (k: keyof SchoolFormErrors): string | undefined => {
    const code = errors[k];
    if (!code) return undefined;
    return code === 'required' || code === 'invalid' ? t(`common.${code}`) : t(`schoolForm.${code}` as 'schoolForm.errSlug');
  };
}
