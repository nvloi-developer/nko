'use client';
import { useTranslations } from 'next-intl';
import { errorMessageKey } from './api-error';

const KNOWN = ['NETWORK', 'VALIDATION_FAILED', 'UNAUTHENTICATED', 'PERMISSION_DENIED', 'ACCOUNT_LOCKED', 'NOT_FOUND', 'RATE_LIMITED', 'CONFLICT', 'INTERNAL_ERROR'] as const;

/** error.code from the API → translated sentence (messages errors.*). Backend never sends display text. */
export function useErrorMessage(extraKnown: readonly string[] = []): (e: unknown) => string {
  const t = useTranslations('errors');
  return (e) => t(errorMessageKey(e, [...KNOWN, ...extraKnown]) as 'generic');
}
