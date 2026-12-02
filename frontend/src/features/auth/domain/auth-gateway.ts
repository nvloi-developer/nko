/** Port: what the UI needs from the auth provider. Supabase is one adapter (infrastructure/supabase-auth.gateway.ts). */
export type AuthErrorCode = 'BAD_CREDENTIALS' | 'EMAIL_TAKEN' | 'NETWORK' | 'UNKNOWN';

export interface AuthSessionUser {
  id: string;
  email: string | null;
  fullName: string | null;
}

export interface AuthGateway {
  signInWithPassword(email: string, password: string): Promise<{ error: AuthErrorCode | null }>;
  signUp(email: string, password: string, fullName: string): Promise<{ error: AuthErrorCode | null; hasSession: boolean }>;
  signInWithGoogle(redirectTo: string): Promise<{ error: AuthErrorCode | null }>;
  signOut(): Promise<void>;
  currentUser(): Promise<AuthSessionUser | null>;
  onChange(cb: (user: AuthSessionUser | null) => void): () => void;
}
