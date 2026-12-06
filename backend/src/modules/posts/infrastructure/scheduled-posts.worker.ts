import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { SCHEDULED_POSTS_POLL_INTERVAL_MS } from '../../../shared/domain/constants/limits';
import { APP_ENV, AppEnv } from '../../../shared/infrastructure/config/env';
import { AdminPostsUseCase } from '../application/admin-posts.use-cases';

/**
 * Publishes posts / revisions whose "Hẹn giờ" time has passed. Shares the OUTBOX_WORKER switch with the email worker
 * (one flag = "this instance runs background jobs").
 */
@Injectable()
export class ScheduledPostsWorker implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger('ScheduledPosts');
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(private readonly posts: AdminPostsUseCase, @Inject(APP_ENV) private readonly env: AppEnv) {}

  onApplicationBootstrap(): void {
    if (!this.env.OUTBOX_WORKER) return;
    void this.tick();
    this.timer = setInterval(() => void this.tick(), SCHEDULED_POSTS_POLL_INTERVAL_MS);
    this.timer.unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async tick(): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    try {
      const n = await this.posts.publishDue();
      if (n) this.log.log(`published ${n} scheduled post(s)`);
      return n;
    } catch (e) {
      this.log.warn(`scheduled publish failed: ${(e as Error).message}`);
      return 0;
    } finally {
      this.running = false;
    }
  }
}
