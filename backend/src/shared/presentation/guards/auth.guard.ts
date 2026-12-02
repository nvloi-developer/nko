import { CanActivate, ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ACTOR_RESOLVER, ActorResolver, TOKEN_VERIFIER, TokenVerifier } from '../../application/ports/identity.port';
import { AccountLockedError, PermissionDeniedError, UnauthenticatedError } from '../../domain/domain-error';
import { PermissionCode } from '../../domain/constants/permissions';
import {
  ADMIN_AUTHENTICATED_KEY,
  AuthedRequest,
  IS_PUBLIC_KEY,
  OPTIONAL_AUTH_KEY,
  PERMISSION_KEY,
  SUPER_ADMIN_ONLY_KEY,
} from '../decorators/auth.decorators';

const ADMIN_API_PREFIX = '/api/v1/admin';

/**
 * One global guard, three steps (nko-auth §4):
 * 1. authenticate (Supabase JWT, skipped for @Public)  2. admin routes need admin|super_admin
 * 3. permission (@RequirePermission) or @SuperAdminOnly. Admin routes without either are denied (fail closed).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(TOKEN_VERIFIER) private readonly verifier: TokenVerifier,
    @Inject(ACTOR_RESOLVER) private readonly actors: ActorResolver,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request & AuthedRequest>();
    const meta = <T>(key: string) => this.reflector.getAllAndOverride<T>(key, [ctx.getHandler(), ctx.getClass()]);
    const isPublic = meta<boolean>(IS_PUBLIC_KEY);
    const token = this.extractToken(req);

    if (isPublic) {
      if (meta<boolean>(OPTIONAL_AUTH_KEY) && token) {
        req.actor = (await this.tryResolve(token, req)) ?? undefined;
      }
      return true;
    }

    if (!token) throw new UnauthenticatedError();
    const verified = await this.verifier.verify(token);
    const actor = await this.actors.resolve(verified, { ipAddress: req.ip, userAgent: req.headers['user-agent'] });
    if (!actor) throw new UnauthenticatedError('Profile not found');
    req.actor = actor;

    const isAdminRoute = req.originalUrl.startsWith(ADMIN_API_PREFIX);
    if (!isAdminRoute) return true;

    if (!actor.isAdmin) throw new PermissionDeniedError('Admin access required');
    if (meta<boolean>(SUPER_ADMIN_ONLY_KEY)) {
      if (!actor.isSuperAdmin) throw new PermissionDeniedError('Super admin only');
      return true;
    }
    const permission = meta<PermissionCode>(PERMISSION_KEY);
    if (permission) {
      if (!actor.can(permission)) throw new PermissionDeniedError();
      return true;
    }
    if (meta<boolean>(ADMIN_AUTHENTICATED_KEY)) return true;
    throw new PermissionDeniedError('Route has no permission declared');
  }

  private extractToken(req: Request): string | null {
    const header = req.headers.authorization;
    return header?.startsWith('Bearer ') ? header.slice(7) : null;
  }

  private async tryResolve(token: string, req: Request) {
    try {
      const verified = await this.verifier.verify(token);
      return await this.actors.resolve(verified, { ipAddress: req.ip, userAgent: req.headers['user-agent'] });
    } catch (error) {
      if (error instanceof AccountLockedError) throw error;
      return null;
    }
  }
}
