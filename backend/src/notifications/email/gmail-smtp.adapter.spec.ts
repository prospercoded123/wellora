import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { GmailSmtpAdapter } from './gmail-smtp.adapter';

interface SentMessage {
  from: string;
  to: string;
  subject: string;
  text: string;
}

class CapturingGmailSmtpAdapter extends GmailSmtpAdapter {
  readonly sent: SentMessage[] = [];

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected createTransporter(_settings: {
    user: string;
    appPassword: string;
    from: string;
  }) {
    return {
      sendMail: (message: SentMessage) => {
        this.sent.push(message);
        return Promise.resolve();
      },
    };
  }
}

const originalSettings = {
  user: process.env.GMAIL_SMTP_USER,
  password: process.env.GMAIL_SMTP_APP_PASSWORD,
  from: process.env.GMAIL_SMTP_FROM,
};

describe('GmailSmtpAdapter', () => {
  beforeEach(() => {
    process.env.GMAIL_SMTP_USER = 'notifications@example.test';
    process.env.GMAIL_SMTP_APP_PASSWORD = 'test-password';
    process.env.GMAIL_SMTP_FROM = 'Wellora <notifications@example.test>';
  });

  afterEach(() => {
    restoreEnvironmentVariable('GMAIL_SMTP_USER', originalSettings.user);
    restoreEnvironmentVariable(
      'GMAIL_SMTP_APP_PASSWORD',
      originalSettings.password,
    );
    restoreEnvironmentVariable('GMAIL_SMTP_FROM', originalSettings.from);
  });

  it('sends only the static content for the selected template', async () => {
    const adapter = new CapturingGmailSmtpAdapter();

    await adapter.send({
      to: 'client@example.test',
      template: 'booking_update',
    });

    expect(adapter.sent).toEqual([
      {
        from: 'Wellora <notifications@example.test>',
        to: 'client@example.test',
        subject: 'An update to your session',
        text: 'There is an update to your session. Sign in to review it.',
      },
    ]);
  });
});

function restoreEnvironmentVariable(
  key: string,
  value: string | undefined,
): void {
  if (value === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = value;
  }
}
