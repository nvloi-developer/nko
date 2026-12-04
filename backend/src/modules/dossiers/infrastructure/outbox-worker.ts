import { Inject, Injectable, Logger, OnApplicationShutdown, OnApplicationBootstrap } from '@nestjs/common';
import { EMAIL_SENDER, EmailSender } from '../../../shared/application/ports/email-sender.port';
import { OUTBOX_BATCH_SIZE, OUTBOX_MAX_ATTEMPTS, OUTBOX_POLL_INTERVAL_MS } from '../../../shared/domain/constants/limits';
import { APP_ENV, AppEnv } from '../../../shared/infrastructure/config/env';
import { PrismaService } from '../../../shared/infrastructure/prisma/prisma.service';

interface Claimed {
  id: bigint;
  dossier_id: string | null;
  to_email: string;
  subject: string;
  body: string;
  attempts: number;
}

/**
 * Sends due outbox emails. Rows are claimed with FOR UPDATE SKIP LOCKED and leased for 10 minutes, so two API
 * instances never send the same email; a failure retries on the next lease until OUTBOX_MAX_ATTEMPTS.
 * Without SMTP the worker logs one warning and leaves everything queued.
 */
@Injectable()
export class OutboxWorker implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly log = new Logger('EmailOutbox');
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private warned = false;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(EMAIL_SENDER) private readonly sender: EmailSender,
    @Inject(APP_ENV) private readonly env: AppEnv,
  ) {}

  onApplicationBootstrap(): void {
    if (!this.env.OUTBOX_WORKER) return;
    this.timer = setInterval(() => void this.tick(), OUTBOX_POLL_INTERVAL_MS);
    this.timer.unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async tick(): Promise<number> {
    if (this.running) return 0;
    if (!this.sender.configured) {
      if (!this.warned) this.log.warn('SMTP_HOST is not set: dossier emails stay queued in email_outbox');
      this.warned = true;
      return 0;
    }
    this.running = true;
    try {
      const rows = await this.prisma.$queryRaw<Claimed[]>`
        UPDATE email_outbox SET attempts = attempts + 1, send_after = now() + interval '10 minutes'
        WHERE id IN (
          SELECT id FROM email_outbox WHERE status = 'PENDING' AND send_after <= now()
          ORDER BY send_after LIMIT ${OUTBOX_BATCH_SIZE} FOR UPDATE SKIP LOCKED)
        RETURNING id, dossier_id, to_email, subject, body, attempts`;
      for (const r of rows) await this.deliver(r);
      return rows.length;
    } finally {
      this.running = false;
    }
  }

  private async deliver(r: Claimed): Promise<void> {
    try {
      await this.sender.send({ to: r.to_email, subject: r.subject, text: r.body });
      await this.prisma.$transaction([
        this.prisma.emailOutbox.update({ where: { id: r.id }, data: { status: 'SENT', sentAt: new Date(), lastError: null } }),
        ...(r.dossier_id
          ? [this.prisma.dossierEvent.create({ data: { dossierId: r.dossier_id, actorId: null, type: 'EMAIL', note: r.subject, meta: { outboxId: r.id.toString() } } })]
          : []),
      ]);
    } catch (e) {
      const failed = r.attempts >= OUTBOX_MAX_ATTEMPTS;
      // message only: never log the address or the body (personal data)
      this.log.warn(`outbox #${r.id} failed (attempt ${r.attempts}${failed ? ', giving up' : ''}): ${(e as Error).message}`);
      await this.prisma.emailOutbox.update({ where: { id: r.id }, data: { lastError: (e as Error).message.slice(0, 500), ...(failed ? { status: 'FAILED' } : {}) } });
    }
  }
}
