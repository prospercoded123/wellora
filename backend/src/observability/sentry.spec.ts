import { describe, expect, it } from '@jest/globals';
import * as Sentry from '@sentry/node';
import { scrubSentryEvent } from './sentry';

describe('scrubSentryEvent', () => {
  it('keeps only the user ID and safe error diagnostics', () => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const event: Sentry.ErrorEvent = {
      type: undefined,
      user: {
        id: 'user-123',
        email: 'client@example.test',
        username: 'Client name',
      },
      request: { data: 'private chat content' },
      extra: { testAnswers: ['private answer'] },
      contexts: { care: { score: 42 } },
      message: 'A preference contained private text',
      exception: {
        values: [
          {
            type: 'Error',
            value: 'private health details',
            stacktrace: {
              frames: [
                {
                  filename: 'service.js',
                  function: 'saveRecord',
                  pre_context: ['private source context'],
                  vars: { answer: 'private answer' },
                },
              ],
            },
          },
        ],
      },
    };

    const scrubbed = scrubSentryEvent(event, 'api');

    expect(scrubbed.user).toEqual({ id: 'user-123' });
    expect(scrubbed.request).toBeUndefined();
    expect(scrubbed.extra).toBeUndefined();
    expect(scrubbed.contexts).toBeUndefined();
    expect(scrubbed.message).toBeUndefined();
    expect(JSON.stringify(scrubbed)).not.toContain('client@example.test');
    expect(JSON.stringify(scrubbed)).not.toContain('private');
    expect(scrubbed.exception?.values?.[0]?.value).toBe('Application error');
    expect(scrubbed.tags).toEqual({ service: 'api' });
  });
});
