export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey: string;
}

/** A transport-independent mail boundary. */
export interface MailerService {
  send(message: MailMessage): Promise<void>;
}

export const MAILER_SERVICE = Symbol('MAILER_SERVICE');
