import * as Sentry from '@sentry/node';

export function initializeSentry(service: 'api' | 'worker'): boolean {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) {
    return false;
  }

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV || 'development',
    maxBreadcrumbs: 0,
    tracesSampleRate: 0,
    beforeSend: (event) => scrubSentryEvent(event, service),
  });

  return true;
}

export function scrubSentryEvent(
  event: Sentry.ErrorEvent,
  service: 'api' | 'worker',
): Sentry.ErrorEvent {
  const userId = typeof event.user?.id === 'string' ? event.user.id : undefined;

  event.request = undefined;
  event.extra = undefined;
  event.contexts = undefined;
  event.breadcrumbs = [];
  event.tags = { service };
  event.message = undefined;
  event.logentry = undefined;
  event.spans = undefined;
  event.transaction = 'wellora.error';
  event.fingerprint = undefined;
  event.server_name = undefined;
  event.threads = undefined;
  event.debug_meta = undefined;
  event.user = userId ? { id: userId } : undefined;

  if (event.exception?.values) {
    event.exception.values = event.exception.values.map((exception) => ({
      type: exception.type,
      value: 'Application error',
      stacktrace: exception.stacktrace
        ? {
            frames: exception.stacktrace.frames?.map((frame) => ({
              filename: frame.filename,
              abs_path: frame.abs_path,
              function: frame.function,
              module: frame.module,
              lineno: frame.lineno,
              colno: frame.colno,
              in_app: frame.in_app,
            })),
          }
        : undefined,
    }));
  }

  return event;
}
