import { Inject, Injectable } from '@nestjs/common';
import { createTransport, Transporter } from 'nodemailer';
import { EmailSender, OutgoingEmail } from '../../application/ports/email-sender.port';
import { APP_ENV, AppEnv } from '../config/env';

/** Company SMTP (nodemailer). Plain-text, Vietnamese only. */
@Injectable()
export class SmtpEmailSender implements EmailSender {
  private readonly transport: Transporter | null;
  private readonly from: string;

  constructor(@Inject(APP_ENV) env: AppEnv) {
    this.from = env.SMTP_FROM;
    this.transport = env.SMTP_HOST
      ? createTransport({
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_SECURE,
          auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS ?? '' } : undefined,
        })
      : null;
  }

  get configured(): boolean {
    return this.transport !== null;
  }

  async send(email: OutgoingEmail): Promise<void> {
    if (!this.transport) throw new Error('SMTP is not configured');
    await this.transport.sendMail({ from: this.from, to: email.to, subject: email.subject, text: email.text });
  }
}
