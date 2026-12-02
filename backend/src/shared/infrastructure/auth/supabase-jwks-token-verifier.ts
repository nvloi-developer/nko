import { Inject, Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, JWTPayload } from 'jose';
import { TokenVerifier, VerifiedToken } from '../../application/ports/identity.port';
import { UnauthenticatedError } from '../../domain/domain-error';
import { JWKS_CACHE_MAX_AGE_MS } from '../../domain/constants/limits';
import { APP_ENV, AppEnv } from '../config/env';

/**
 * Verifies Supabase access tokens with the project's JWKS (asymmetric keys).
 * Falls back to the legacy HS256 secret when SUPABASE_JWT_SECRET is set (older projects).
 */
@Injectable()
export class SupabaseJwksTokenVerifier implements TokenVerifier {
  private readonly issuer: string;
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;
  private readonly hsSecret?: Uint8Array;

  constructor(@Inject(APP_ENV) env: AppEnv) {
    this.issuer = `${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1`;
    this.jwks = createRemoteJWKSet(new URL(env.SUPABASE_JWKS_URL ?? `${this.issuer}/.well-known/jwks.json`), {
      cacheMaxAge: JWKS_CACHE_MAX_AGE_MS,
    });
    if (env.SUPABASE_JWT_SECRET) this.hsSecret = new TextEncoder().encode(env.SUPABASE_JWT_SECRET);
  }

  async verify(token: string): Promise<VerifiedToken> {
    const options = { issuer: this.issuer, audience: 'authenticated' };
    let payload: JWTPayload;
    try {
      const header = JSON.parse(Buffer.from(token.split('.')[0] ?? '', 'base64url').toString('utf8')) as { alg?: string };
      payload =
        header.alg === 'HS256' && this.hsSecret
          ? (await jwtVerify(token, this.hsSecret, options)).payload
          : (await jwtVerify(token, this.jwks, options)).payload;
    } catch {
      throw new UnauthenticatedError('Invalid or expired token');
    }
    if (!payload.sub) throw new UnauthenticatedError('Invalid token subject');
    return { userId: payload.sub, email: typeof payload.email === 'string' ? payload.email : null };
  }
}
