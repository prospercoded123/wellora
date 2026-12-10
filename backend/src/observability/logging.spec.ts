import { afterAll, describe, expect, it } from '@jest/globals';
import { Writable } from 'node:stream';
import pino from 'pino';
import { LOG_REDACTION, LOG_REDACTION_PATHS } from './logging';

describe('structured log redaction', () => {
  it('redacts credentials and private account or care data', () => {
    const chunks: string[] = [];
    const output = new Writable({
      write(chunk, _encoding, callback) {
        chunks.push(chunk.toString());
        callback();
      },
    });
    const logger = pino({ redact: LOG_REDACTION }, output);

    logger.info({
      req: {
        headers: {
          authorization: 'Bearer secret-token',
          cookie: 'session=secret-cookie',
        },
        body: 'private request body',
      },
      res: { headers: { 'set-cookie': 'session=private-response-cookie' } },
      email: 'client@example.test',
      password: 'secret-password',
      user: {
        id: 'user-123',
        name: 'Client name',
        email: 'client@example.test',
      },
      testAnswers: ['private answer'],
      scores: [42],
      preferences: 'private preference text',
    });

    logger.flush();
    const log = chunks.join('');

    expect(log).not.toContain('secret-token');
    expect(log).not.toContain('secret-cookie');
    expect(log).not.toContain('private-response-cookie');
    expect(log).not.toContain('private request body');
    expect(log).not.toContain('client@example.test');
    expect(log).not.toContain('secret-password');
    expect(log).not.toContain('Client name');
    expect(log).not.toContain('private answer');
    expect(log).not.toContain('42');
    expect(log).not.toContain('private preference text');
    expect(log).toContain('"id":"user-123"');
  });
});
