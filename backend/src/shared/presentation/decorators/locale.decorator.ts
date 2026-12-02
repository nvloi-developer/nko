import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { DEFAULT_LOCALE, Locale, LOCALES } from '../../domain/constants/enums';

/** Reads `?locale=` or `x-locale` header; anything unknown → `vi`. */
export const RequestLocale = createParamDecorator((_d: unknown, ctx: ExecutionContext): Locale => {
  const req = ctx.switchToHttp().getRequest<Request>();
  const raw = (req.query.locale ?? req.headers['x-locale']) as string | undefined;
  return (LOCALES as readonly string[]).includes(raw ?? '') ? (raw as Locale) : DEFAULT_LOCALE;
});
