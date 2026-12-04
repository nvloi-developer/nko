import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { redact } from './redact';

const logger = new Logger('HTTP');
/** Health checks, Swagger and the website's page-view tracking beacon. */
const SKIP = /^\/api\/(docs|v1\/health|v1\/public\/analytics\/events)/;

/**
 * Dev logging: one block per request — method, path, status, duration, then query and body
 * (personal data masked). Written when the response finishes, so the parsed body is available.
 */
export function httpLogger() {
  return (req: Request, res: Response, next: NextFunction) => {
    if (SKIP.test(req.originalUrl)) return next();
    const started = process.hrtime.bigint();
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - started) / 1e6;
      const path = req.originalUrl.split('?')[0];
      const lines = [`${req.method} ${path} → ${res.statusCode} (${ms.toFixed(0)}ms)`];
      if (Object.keys(req.query ?? {}).length) lines.push(`  query: ${JSON.stringify(redact(req.query))}`);
      if (req.body && typeof req.body === 'object' && Object.keys(req.body).length) lines.push(`  body:  ${JSON.stringify(redact(req.body))}`);
      const text = lines.join('\n');
      if (res.statusCode >= 500) logger.error(text);
      else if (res.statusCode >= 400) logger.warn(text);
      else logger.log(text);
    });
    next();
  };
}
