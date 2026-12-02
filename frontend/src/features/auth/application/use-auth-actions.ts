'use client';
import { useCallback } from 'react';
import { isApiError } from '@/shared/api/api-error';
import type { Track } from '@/shared/constants/enums';
import type { Profile } from '@/features/account/domain/profile.types';
import { profileRepository } from '@/features/account/infrastructure/profile.repository';
import type { AuthErrorCode } from '../domain/auth-gateway';
import type { LoginInput, RegisterInput } from '../domain/credentials';
import { useAuth } from './auth-provider';

/** Message keys (root namespace) the auth screens can show. */
export type AuthMessageKey =
  | 'auth.badCred' | 'auth.emailTaken' | 'auth.locked' | 'auth.googleFailed' | 'auth.callbackFailed' | 'auth.confirmEmail'
  | 'errors.NETWORK' | 'errors.generic';

export type AuthResult = { ok: true; profile: Profile } | { ok: false; message: AuthMessageKey; tone: 'danger' | 'info' };

const fromGateway = (e: AuthErrorCode): AuthMessageKey =>
  ({ BAD_CREDENTIALS: 'auth.badCred', EMAIL_TAKEN: 'auth.emailTaken', NETWORK: 'errors.NETWORK', UNKNOWN: 'errors.generic' } as const)[e];
const fail = (message: AuthMessageKey, tone: 'danger' | 'info' = 'danger'): AuthResult => ({ ok: false, message, tone });
const fromApi = (e: unknown): AuthResult => fail(isApiError(e) && e.code === 'ACCOUNT_LOCKED' ? 'auth.locked' : isApiError(e) && e.code === 'NETWORK' ? 'errors.NETWORK' : 'errors.generic');

/** Student auth use cases (nko-auth §5). Screens only render forms and react to the result. */
export function useAuthActions() {
  const { gateway, refreshProfile, setProfile } = useAuth();

  const afterSession = useCallback(async (): Promise<AuthResult> => {
    const r = await refreshProfile();
    if (r.profile) return { ok: true, profile: r.profile };
    return fail(r.locked ? 'auth.locked' : 'errors.generic');
  }, [refreshProfile]);

  const login = useCallback(async (input: LoginInput): Promise<AuthResult> => {
    const { error } = await gateway.signInWithPassword(input.email.trim(), input.password);
    if (error) return fail(fromGateway(error));
    return afterSession();
  }, [gateway, afterSession]);

  /** signUp → signed in right away (email confirmation off) → POST /public/me/onboarding with the chosen profile type. */
  const register = useCallback(async (input: RegisterInput): Promise<AuthResult> => {
    const { error, hasSession } = await gateway.signUp(input.email.trim(), input.password, input.fullName.trim());
    if (error) return fail(fromGateway(error));
    if (!hasSession) return fail('auth.confirmEmail', 'info');
    try {
      const p = await profileRepository.onboarding(input.profileType, input.fullName.trim());
      setProfile(p);
      return { ok: true, profile: p };
    } catch (e) {
      return fromApi(e);
    }
  }, [gateway, setProfile]);

  const completeOnboarding = useCallback(async (profileType: Track): Promise<AuthResult> => {
    try {
      const p = await profileRepository.onboarding(profileType);
      setProfile(p);
      return { ok: true, profile: p };
    } catch (e) {
      return fromApi(e);
    }
  }, [setProfile]);

  return { login, register, completeOnboarding };
}
