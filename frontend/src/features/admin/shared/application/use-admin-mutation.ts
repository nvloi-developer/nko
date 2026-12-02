'use client';
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { isApiError } from '@/shared/api/api-error';
import { useErrorMessage } from '@/shared/api/use-error-message';
import { useToast } from '@/shared/ui/toast';
import { useAdminSession } from './admin-session-provider';

interface Options<TRes, TVars> {
  /** Toast text after success (omit for silent). */
  success?: string | ((res: TRes, vars: TVars) => string);
  /** Query keys to invalidate after success. */
  invalidate?: QueryKey[];
  onSuccess?: (res: TRes, vars: TVars) => void;
  /** Map specific API codes to messages (e.g. business-rule violations). */
  errorText?: (code: string) => string | undefined;
}

/**
 * Every CMS write goes through here: toast on success, translated error toast, cache invalidation,
 * and a session refresh on 403 so a revoked permission hides its buttons right away.
 */
export function useAdminMutation<TVars, TRes = unknown>(fn: (vars: TVars) => Promise<TRes>, o: Options<TRes, TVars> = {}) {
  const qc = useQueryClient();
  const toast = useToast();
  const t = useTranslations('admin.common');
  const errorMessage = useErrorMessage();
  const { refresh } = useAdminSession();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (res, vars) => {
      await Promise.all((o.invalidate ?? []).map((queryKey) => qc.invalidateQueries({ queryKey })));
      if (o.success) toast.show(typeof o.success === 'function' ? o.success(res, vars) : o.success, 'success');
      o.onSuccess?.(res, vars);
    },
    onError: (e) => {
      if (isApiError(e) && e.status === 403) void refresh();
      const custom = isApiError(e) ? o.errorText?.(e.code) : undefined;
      toast.show(custom ?? (isApiError(e) && e.status === 409 ? t('conflict') : errorMessage(e)), 'error');
    },
  });
}
