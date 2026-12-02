'use client';
import type { AuthError, User } from '@supabase/supabase-js';
import type { AuthErrorCode, AuthGateway, AuthSessionUser } from '../domain/auth-gateway';
import { getSupabaseBrowser } from './supabase-browser';

const toUser = (u: User | null | undefined): AuthSessionUser | null =>
  u ? { id: u.id, email: u.email ?? null, fullName: (u.user_metadata?.full_name as string | undefined) ?? (u.user_metadata?.name as string | undefined) ?? null } : null;

function mapError(e: AuthError | null): AuthErrorCode | null {
  if (!e) return null;
  if (e.status === 0 || /fetch/i.test(e.message)) return 'NETWORK';
  if (e.code === 'invalid_credentials' || e.status === 400 && /invalid/i.test(e.message)) return 'BAD_CREDENTIALS';
  if (e.code === 'user_already_exists' || e.code === 'email_exists' || /already registered/i.test(e.message)) return 'EMAIL_TAKEN';
  return 'UNKNOWN';
}

/** Supabase adapter of AuthGateway — the only place that talks to supabase.auth on the client. */
export const supabaseAuthGateway: AuthGateway = {
  async signInWithPassword(email, password) {
    const { error } = await getSupabaseBrowser().auth.signInWithPassword({ email, password });
    return { error: mapError(error) };
  },
  async signUp(email, password, fullName) {
    const { data, error } = await getSupabaseBrowser().auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    // Supabase returns a user with no identities when the email already exists (and confirm-email is on).
    if (!error && data.user && data.user.identities?.length === 0) return { error: 'EMAIL_TAKEN', hasSession: false };
    return { error: mapError(error), hasSession: !!data.session };
  },
  async signInWithGoogle(redirectTo) {
    const { error } = await getSupabaseBrowser().auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
    return { error: mapError(error) };
  },
  async signOut() {
    await getSupabaseBrowser().auth.signOut();
  },
  async currentUser() {
    const { data } = await getSupabaseBrowser().auth.getSession();
    return toUser(data.session?.user);
  },
  onChange(cb) {
    const { data } = getSupabaseBrowser().auth.onAuthStateChange((_event, session) => cb(toUser(session?.user)));
    return () => data.subscription.unsubscribe();
  },
};
