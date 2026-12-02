import { applyDecorators, createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Actor } from '../../domain/actor';
import { UnauthenticatedError } from '../../domain/domain-error';
import { PermissionCode } from '../../domain/constants/permissions';

export const IS_PUBLIC_KEY = 'nko:isPublic';
export const OPTIONAL_AUTH_KEY = 'nko:optionalAuth';
export const PERMISSION_KEY = 'nko:permission';
export const SUPER_ADMIN_ONLY_KEY = 'nko:superAdminOnly';
export const ADMIN_AUTHENTICATED_KEY = 'nko:adminAuthenticated';

/** No login required. */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC_KEY, true);
/** Public, but attaches the actor when a valid token is sent (e.g. lead form links user_id). */
export const OptionalAuth = (): MethodDecorator & ClassDecorator =>
  applyDecorators(SetMetadata(IS_PUBLIC_KEY, true), SetMetadata(OPTIONAL_AUTH_KEY, true));
/** Admin route guarded by one permission code. */
export const RequirePermission = (code: PermissionCode): MethodDecorator & ClassDecorator =>
  applyDecorators(SetMetadata(PERMISSION_KEY, code), ApiBearerAuth());
/** Admins & Permissions screens — never grantable. */
export const SuperAdminOnly = (): MethodDecorator & ClassDecorator =>
  applyDecorators(SetMetadata(SUPER_ADMIN_ONLY_KEY, true), ApiBearerAuth());
/** Admin route that only needs an admin login (e.g. /admin/auth/me). */
export const AdminAuthenticated = (): MethodDecorator & ClassDecorator =>
  applyDecorators(SetMetadata(ADMIN_AUTHENTICATED_KEY, true), ApiBearerAuth());

export interface AuthedRequest {
  actor?: Actor;
}

export const CurrentActor = createParamDecorator((_data: unknown, ctx: ExecutionContext): Actor => {
  const actor = ctx.switchToHttp().getRequest<AuthedRequest>().actor;
  if (!actor) throw new UnauthenticatedError();
  return actor;
});

export const OptionalActor = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Actor | null => ctx.switchToHttp().getRequest<AuthedRequest>().actor ?? null,
);
