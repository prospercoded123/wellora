import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseService } from './database/database.service';

describe('AppController', () => {
  let appController: AppController;
  let checkConnection: jest.Mock;

  beforeEach(async () => {
    checkConnection = jest
      .fn<() => Promise<void>>()
      .mockResolvedValue(undefined);
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: DatabaseService,
          useValue: { checkConnection },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });

  it('checks the database before reporting API health', async () => {
    await expect(appController.getHealth()).resolves.toEqual({ status: 'ok' });
    expect(checkConnection).toHaveBeenCalledTimes(1);
  });
});
