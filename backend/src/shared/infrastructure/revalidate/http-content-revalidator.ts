import { Inject, Injectable, Logger } from '@nestjs/common';
import { ContentRevalidator } from '../../application/ports/content-revalidator.port';
import { CacheTag } from '../../domain/constants/cache-tags';
import { APP_ENV, AppEnv } from '../config/env';

/** Calls the Next.js revalidate route. Errors are logged only (data is already committed). */
@Injectable()
export class HttpContentRevalidator implements ContentRevalidator {
  private readonly logger = new Logger(HttpContentRevalidator.name);
  constructor(@Inject(APP_ENV) private readonly env: AppEnv) {}

  async revalidate(tags: readonly CacheTag[]): Promise<void> {
    try {
      const res = await fetch(`${this.env.FRONTEND_URL}/api/revalidate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-revalidate-secret': this.env.REVALIDATE_SECRET },
        body: JSON.stringify({ tags }),
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) this.logger.warn(`Revalidate failed: HTTP ${res.status}`);
    } catch (error) {
      this.logger.warn(`Revalidate failed: ${(error as Error).message}`);
    }
  }
}
