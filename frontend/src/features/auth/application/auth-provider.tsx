'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isApiError } from '@/shared/api/api-error';
import type { Profile } from '@/features/account/domain/profile.types';
import { profileRepository } from '@/features/account/infrastructure/profile.repository';
import { supabaseAuthGateway } from '../infrastructure/supabase-auth.gateway';
import type { AuthGateway } from '../domain/auth-gateway';

export type AuthStatus = 'loading' | 'guest' | 'authenticated' | 'locked';
export type ProfileLoad = { profile: Profile; locked: false } | { profile: null; locked: boolean };

interface AuthContextValue {
  status: AuthStatus;
  profile: Profile | null;
  gateway: AuthGateway;
  /** Reloads GET /public/me. `locked` = account locked (session already signed out). */
  refreshProfile: () => Promise<ProfileLoad>;
  setProfile: (p: Profile) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Website session state: Supabase session (gateway) + NKO profile from GET /public/me. */
export function AuthProvider({ children, gateway = supabaseAuthGateway }: { children: ReactNode; gateway?: AuthGateway }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [profile, setProfileState] = useState<Profile | null>(null);
  const currentId = useRef<string | null>(null);

  const load = useCallback(async (): Promise<ProfileLoad> => {
    try {
      const p = await profileRepository.me();
      setProfileState(p);
      setStatus('authenticated');
      return { profile: p, locked: false };
    } catch (e) {
      const locked = isApiError(e) && e.code === 'ACCOUNT_LOCKED';
      if (locked) await gateway.signOut();
      setStatus(locked ? 'locked' : 'guest');
      setProfileState(null);
      return { profile: null, locked };
    }
  }, [gateway]);

  useEffect(() => {
    let alive = true;
    const handle = (userId: string | null) => {
      if (!alive || userId === currentId.current) return;
      currentId.current = userId;
      if (!userId) {
        setProfileState(null);
        setStatus((s) => (s === 'locked' ? s : 'guest'));
      } else void load();
    };
    void gateway.currentUser().then((u) => {
      if (!u) {
        currentId.current = null;
        if (alive) setStatus('guest');
      } else handle(u.id);
    });
    const off = gateway.onChange((u) => handle(u?.id ?? null));
    return () => { alive = false; off(); };
  }, [gateway, load]);

  const signOut = useCallback(async () => {
    await gateway.signOut();
    currentId.current = null;
    setProfileState(null);
    setStatus('guest');
  }, [gateway]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, profile, gateway, refreshProfile: load, setProfile: (p) => { setProfileState(p); setStatus('authenticated'); }, signOut }),
    [status, profile, gateway, load, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
