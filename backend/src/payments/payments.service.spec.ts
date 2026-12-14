import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsService } from './payments.service';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import { SettingsService } from '../settings/settings.service';
import { DailyService } from '../video/daily.service';

describe('PaymentsService', () => {
  let service: PaymentsService;
  let mockDb: any;
  let mockSettingsService: any;
  let mockDailyService: any;

  beforeEach(async () => {
    mockDb = {
      select: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([]),
      insert: jest.fn().mockReturnThis(),
      values: jest.fn().mockReturnThis(),
      returning: jest.fn().mockResolvedValue([{ id: 'test-payment-id' }]),
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      transaction: jest.fn(),
    };

    mockSettingsService = {
      getCurrentPlatformFeeBps: jest.fn(),
    };

    mockDailyService = {
      createRoom: jest.fn(),
      generateToken: jest.fn(),
      checkRoomStatus: jest.fn(),
      getRoomExpiry: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        {
          provide: DRIZZLE_DATABASE,
          useValue: mockDb,
        },
        {
          provide: SettingsService,
          useValue: mockSettingsService,
        },
        {
          provide: DailyService,
          useValue: mockDailyService,
        },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('calculateRefund', () => {
    it('should return 100% refund when session is more than 24 hours away', () => {
      const sessionStart = new Date();
      sessionStart.setHours(sessionStart.getHours() + 48);

      const result = service.calculateRefund(
        sessionStart,
        100000, // 100,000 kobo = ₦1,000
        1500,   // 15% platform fee = 15,000 kobo
        1500 + 100, // merchant fee = 1,500 + 100 = 1,600 kobo
      );

      expect(result.amountKobo).toBe(100000);
      expect(result.refundablePercentage).toBe(100);
      expect(result.platformFeeRefundedKobo).toBe(1500);
      expect(result.merchantFeeRefundedKobo).toBe(1600);
    });

    it('should return 0% refund when session is less than 24 hours away', () => {
      const sessionStart = new Date();
      sessionStart.setHours(sessionStart.getHours() + 12);

      const result = service.calculateRefund(
        sessionStart,
        100000,
        1500,
        1600,
      );

      expect(result.amountKobo).toBe(0);
      expect(result.refundablePercentage).toBe(0);
      expect(result.platformFeeRefundedKobo).toBe(0);
      expect(result.merchantFeeRefundedKobo).toBe(0);
    });
  });
});