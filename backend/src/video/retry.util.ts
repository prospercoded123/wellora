/**
 * Retry utility for handling transient failures with exponential backoff
 */

export interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
  retryableStatuses?: number[];
  retryableErrors?: string[];
}

export interface RetryResult<T> {
  success: boolean;
  result?: T;
  error?: Error;
  attempts: number;
  totalTimeMs: number;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxAttempts: 3,
  baseDelayMs: 500,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  retryableStatuses: [408, 429, 500, 502, 503, 504],
  retryableErrors: ['ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', 'socket hang up'],
};

function isRetryableError(error: unknown, options: Required<RetryOptions>): boolean {
  if (error instanceof Response) {
    return options.retryableStatuses.includes(error.status);
  }
  if (error instanceof Error) {
    return options.retryableErrors.some(e => error.message.includes(e));
  }
  return false;
}

function calculateDelay(attempt: number, options: Required<RetryOptions>): number {
  const delay = Math.min(
    options.baseDelayMs * Math.pow(options.backoffMultiplier, attempt),
    options.maxDelayMs,
  );
  // Add jitter (0-25% of delay)
  return delay + Math.random() * delay * 0.25;
}

/**
 * Execute a function with retry logic and exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<RetryResult<T>> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const startTime = Date.now();
  let lastError: Error | undefined;

  for (let attempt = 0; attempt < opts.maxAttempts; attempt++) {
    try {
      const result = await fn();
      return {
        success: true,
        result,
        attempts: attempt + 1,
        totalTimeMs: Date.now() - startTime,
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Don't retry on the last attempt
      if (attempt === opts.maxAttempts - 1) {
        break;
      }

      // Check if error is retryable
      if (!isRetryableError(error, opts)) {
        break;
      }

      // Wait before retrying
      const delay = calculateDelay(attempt, opts);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  return {
    success: false,
    error: lastError,
    attempts: opts.maxAttempts,
    totalTimeMs: Date.now() - startTime,
  };
}

/**
 * Wrap a fetch call with retry logic
 */
export async function fetchWithRetry(
  url: string,
  init?: RequestInit,
  options: RetryOptions = {},
): Promise<Response> {
  const result = await withRetry(
    () => fetch(url, init),
    options,
  );

  if (!result.success) {
    throw result.error ?? new Error('Fetch failed after retries');
  }
  return result.result!;
}