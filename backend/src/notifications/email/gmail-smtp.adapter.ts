import { Injectable } from '@nestjs/common';
import nodemailer from 'nodemailer';
import type {
  EmailMessage,
  EmailProvider,
  EmailTemplateId,
} from './email-provider.interface';

const EMAIL_TEMPLATES: Partial<Record<
  EmailTemplateId,
  { subject: string; text: string }
>> = {
  account_update: {
    subject: 'An update to your Wellora account',
    text: 'There is an update to your Wellora account. Sign in to review it.',
  },
  booking_update: {
    subject: 'An update to your session',
    text: 'There is an update to your session. Sign in to review it.',
  },
  payment_update: {
    subject: 'An update to your payment',
    text: 'There is an update to your payment. Sign in to review it.',
  },
  invitation_sent: {
    subject: 'Invitation to join Wellora',
    text: 'You have been invited to join Wellora. Accept the invitation to get started.',
  },
  verification_update: {
    subject: 'Verification update',
    text: 'Your verification status has been updated. Sign in to review it.',
  },
};

interface SmtpSettings {
  user: string;
  appPassword: string;
  from: string;
}

interface SmtpTransport {
  sendMail(message: {
    from: string;
    to: string;
    subject: string;
    text: string;
  }): Promise<unknown>;
}

@Injectable()
export class GmailSmtpAdapter implements EmailProvider {
  private transporter?: SmtpTransport;
  private settings?: SmtpSettings;

  async send(message: EmailMessage): Promise<void> {
    const settings = this.getSettings();
    this.transporter ??= this.createTransporter(settings);
    const template = EMAIL_TEMPLATES[message.template];
    if (!template) {
      throw new Error(`Unsupported email template: ${message.template}`);
    }

    await this.transporter.sendMail({
      from: settings.from,
      to: message.to,
      subject: template.subject,
      text: template.text,
    });
  }

  protected createTransporter(settings: SmtpSettings): SmtpTransport {
    return nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: settings.user,
        pass: settings.appPassword,
      },
    });
  }

  private getSettings(): SmtpSettings {
    if (this.settings) {
      return this.settings;
    }

    const user = process.env.GMAIL_SMTP_USER?.trim();
    const appPassword = process.env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s/g, '');
    if (!user || !appPassword) {
      throw new Error(
        'GMAIL_SMTP_USER and GMAIL_SMTP_APP_PASSWORD are required to send email',
      );
    }

    this.settings = {
      user,
      appPassword,
      from: process.env.GMAIL_SMTP_FROM?.trim() || user,
    };
    return this.settings;
  }
}
