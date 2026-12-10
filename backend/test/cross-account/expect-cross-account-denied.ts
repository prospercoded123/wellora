import { expect } from '@jest/globals';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

export async function expectCrossAccountDenied(
  attempt: () => unknown | Promise<unknown>,
): Promise<void> {
  try {
    await attempt();
  } catch (error) {
    expect(
      error instanceof ForbiddenException || error instanceof NotFoundException,
    ).toBe(true);
    return;
  }
  throw new Error('Expected cross-account access to be denied');
}
