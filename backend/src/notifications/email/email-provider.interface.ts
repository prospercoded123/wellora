import type { NotificationType } from '../notification.schema';

export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER');

export type EmailTemplateId = NotificationType;

export interface EmailMessage {
  to: string;
  template: EmailTemplateId;
}

export interface EmailProvider {
  send(message: EmailMessage): Promise<void>;
}
