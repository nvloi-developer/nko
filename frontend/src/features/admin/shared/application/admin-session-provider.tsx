'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { isApiError } from '@/shared/api/api-error';
import { ADMIN_ROUTES } from '@/shared/constants/routes';
import { supabaseAuthGateway } from '@/features/auth/infrastructure/supabase-auth.gateway';
import { canAccess, type AccessRequirement, type AdminSession } from '../domain/admin-session';
import { adminAuthRepository } from '../infrastructure/admin-auth.repository';

export type AdminLoginReason = 'expired' | 'notAdmin' | 'locked';
export const adminLoginHref = (reason?: AdminLoginReason) => (reason ? `${ADMIN_ROUTES.login}?reason=${reason}` : ADMIN_ROUTES.login);

interface AdminSessionValue {
  session: AdminSession | null;
  can: (req: AccessRequirement | undefined) => boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AdminSessionValue | null>(null);

/**
 * CMS session: GET /admin/auth/me on load and on window focus (permission changes apply on the next request — nko-auth §4).
 * 401 → login (expired); 403 (not an admin) or locked → sign out + login with the reason.
 */
export function AdminSessionProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<AdminSession | null>(null);

  const refresh = useCallback(async () => {
    try {
      setSession(await adminAuthRepository.me());
    } catch (e) {
      if (!isApiError(e) || e.code === 'NETWORK') return; // keep the current view; next focus retries
      const reason: AdminLoginReason = e.code === 'ACCOUNT_LOCKED' ? 'locked' : e.status === 403 ? 'notAdmin' : 'expired';
      if (reason !== 'expired') await supabaseAuthGateway.signOut();
      router.replace(adminLoginHref(reason));
    }
  }, [router]);

  useEffect(() => {
    void refresh();
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refresh]);

  const signOut = useCallback(async () => {
    await supabaseAuthGateway.signOut();
    router.replace(ADMIN_ROUTES.login);
  }, [router]);

  const value = useMemo<AdminSessionValue>(() => ({ session, can: (req) => canAccess(session, req), refresh, signOut }), [session, refresh, signOut]);
  return <Ctx.Provider value={value}>{session ? children : fallback}</Ctx.Provider>;
}

export function useAdminSession(): AdminSessionValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAdminSession must be used inside <AdminSessionProvider>');
  return ctx;
}
