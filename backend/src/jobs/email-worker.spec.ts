import { describe, expect, it } from '@jest/globals';
import {
  getEmailJobWaitMs,
  hasEmailJobWaitExceeded,
  isRedisMemoryThresholdExceeded,
  JOB_DELAY_ALERT_MS,
} from './email-worker';

describe('email worker alert thresholds', () => {
  it('alerts when a queued email has waited 10 minutes', () => {
    const waitMs = getEmailJobWaitMs(1_000, 1_000 + JOB_DELAY_ALERT_MS);

    expect(waitMs).toBe(JOB_DELAY_ALERT_MS);
    expect(hasEmailJobWaitExceeded(waitMs)).toBe(true);
    expect(hasEmailJobWaitExceeded(waitMs - 1)).toBe(false);
  });

  it('alerts when Redis memory reaches 70 percent of its limit', () => {
    expect(isRedisMemoryThresholdExceeded(699, 1_000)).toBe(false);
    expect(isRedisMemoryThresholdExceeded(700, 1_000)).toBe(true);
    expect(isRedisMemoryThresholdExceeded(700, 0)).toBe(false);
  });
});
