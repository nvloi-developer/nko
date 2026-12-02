import { Actor } from '../../domain/actor';

export const TOKEN_VERIFIER = Symbol('TOKEN_VERIFIER');
export interface VerifiedToken {
  userId: string;
  email: string | null;
}
/** Verifies a Supabase access token (JWKS). Throws UnauthenticatedError when invalid. */
export interface TokenVerifier {
  verify(token: string): Promise<VerifiedToken>;
}

export const ACTOR_RESOLVER = Symbol('ACTOR_RESOLVER');
export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}
/** Loads role, lock state and permissions from the DB (never from the token). */
export interface ActorResolver {
  resolve(token: VerifiedToken, meta: RequestMeta): Promise<Actor | null>;
  invalidate(userId: string): void;
}
