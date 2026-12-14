import { Test, TestingModule } from '@nestjs/testing';
import { SettingsService } from './settings.service';
import { DRIZZLE_DATABASE } from '../database/database.constants';

describe('SettingsService', () => {
  let service: SettingsService;
  let mockDb: any;

  beforeEach(async () => {
    mockDb = {
      select: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue([]),
      transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SettingsService,
        {
          provide: DRIZZLE_DATABASE,
          useValue: mockDb,
        },
      ],
    }).compile();

    service = module.get<SettingsService>(SettingsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getCurrentPlatformFeeBps', () => {
    it('should return default platform fee (1500 bps = 15%) when no config exists', async () => {
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await service.getCurrentPlatformFeeBps();

      expect(result).toBe(1500);
    });

    it('should return configured platform fee when config exists', async () => {
      mockDb.limit.mockResolvedValueOnce([{ feePercentage: 1000 }]); // 10%

      const result = await service.getCurrentPlatformFeeBps();

      expect(result).toBe(1000);
    });
  });

  describe('getCurrentPlatformFeeDecimal', () => {
    it('should return default platform fee as decimal (0.15)', async () => {
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await service.getCurrentPlatformFeeDecimal();

      expect(result).toBe(0.15);
    });
  });

  describe('calculateAmountsWithPlatformFee', () => {
    it('should calculate platform fee and practitioner share correctly', async () => {
      mockDb.limit.mockResolvedValueOnce([]); // Default 15%

      const result = await service.calculateAmountsWithPlatformFee(100000); // ₦1,000

      expect(result.grossAmountKobo).toBe(100000);
      expect(result.platformFeeKobo).toBe(15000); // 15% of 100000 = 15000 (₦150)
      expect(result.practitionerShareKobo).toBe(85000); // 85% of 100000 = 85000 (₦850)
      expect(result.platformFeePercentage).toBe(0.15);
    });
  });

  describe('validateServiceFeeAgainstPlatform', () => {
    it('should reject zero or negative service fees', async () => {
      const resultZero = await service.validateServiceFeeAgainstPlatform(0);
      expect(resultZero.valid).toBe(false);

      const resultNegative =
        await service.validateServiceFeeAgainstPlatform(-100);
      expect(resultNegative.valid).toBe(false);
    });

    it('should accept valid positive service fees', async () => {
      const result = await service.validateServiceFeeAgainstPlatform(500000);
      expect(result.valid).toBe(true);
    });
  });
});
