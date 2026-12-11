import { describe, expect, it, jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import type { Pool } from 'pg';
import { DatabaseService } from './database.service';

describe('DatabaseService', () => {
  it('checks the PostgreSQL connection with a lightweight query', async () => {
    const query = jest
      .fn<(sql: string) => Promise<unknown>>()
      .mockResolvedValue({
        rows: [{ '?column?': 1 }],
      });
    const service = new DatabaseService({ query } as unknown as Pool);

    await expect(service.checkConnection()).resolves.toBeUndefined();
    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it('surfaces connection failures', async () => {
    const error = new Error('database unavailable');
    const query = jest
      .fn<(sql: string) => Promise<unknown>>()
      .mockRejectedValue(error);
    const service = new DatabaseService({ query } as unknown as Pool);
    const loggerError = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);

    await expect(service.checkConnection()).rejects.toBe(error);
    loggerError.mockRestore();
  });
});
