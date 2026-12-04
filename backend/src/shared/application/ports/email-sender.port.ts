export const EMAIL_SENDER = Symbol('EMAIL_SENDER');

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
}

export interface EmailSender {
  /** False when no SMTP server is configured: callers keep the email queued. */
  readonly configured: boolean;
  send(email: OutgoingEmail): Promise<void>;
}
