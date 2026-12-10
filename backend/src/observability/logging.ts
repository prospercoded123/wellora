import pino from 'pino';

export const LOG_REDACTION_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["set-cookie"]',
  'res.headers.authorization',
  'res.headers["set-cookie"]',
  'req.body',
  'body',
  'password',
  '*.password',
  'token',
  '*.token',
  '*.idToken',
  '*.accessToken',
  '*.refreshToken',
  'email',
  '*.email',
  'user.name',
  'user.email',
  'welloraUser.name',
  'welloraUser.email',
  '*.welloraUser.name',
  '*.welloraUser.email',
  'chat',
  '*.chat',
  'chatContent',
  '*.chatContent',
  'testAnswers',
  '*.testAnswers',
  'answers',
  '*.answers',
  'scores',
  '*.scores',
  'preferences',
  '*.preferences',
  'preferenceText',
  '*.preferenceText',
  'err.message',
  'err.stack',
];

export const LOG_REDACTION = {
  paths: LOG_REDACTION_PATHS,
  censor: '[REDACTED]',
};

export function createServiceLogger(service: string) {
  return pino({
    name: service,
    level: process.env.LOG_LEVEL || 'info',
    redact: LOG_REDACTION,
  });
}
