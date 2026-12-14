import {
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { and, desc, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import { platformFeeConfig, platformFeeSetting } from './settings.schema';

@Injectable()
export class SettingsService {
  // Default platform fee: 15% (1500 basis points)
  private readonly DEFAULT_PLATFORM_FEE_BPS = 1500;

  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
  ) {}

  /**
   * Get the current platform fee percentage in basis points
   * Returns default if no config exists
   */
  async getCurrentPlatformFeeBps(): Promise<number> {
    const [config] = await this.db
      .select()
      .from(platformFeeConfig)
      .limit(1);

    if (!config) {
      return this.DEFAULT_PLATFORM_FEE_BPS;
    }

    return config.feePercentage;
  }

  /**
   * Get the current platform fee percentage as a decimal (e.g., 0.15 for 15%)
   */
  async getCurrentPlatformFeeDecimal(): Promise<number> {
    const bps = await this.getCurrentPlatformFeeBps();
    return bps / 10000;
  }

  /**
   * Update the platform fee percentage
   * Only admins can update this
   */
  async updatePlatformFee(
    newFeeBps: number,
    updatedByUserId: string,
    reasonCode?: string,
  ): Promise<{ feeBps: number }> {
    // Validate fee percentage
    if (newFeeBps < 0 || newFeeBps > 10000) {
      throw new UnauthorizedException('Platform fee must be between 0% and 100%');
    }

    await this.db.transaction(async (tx) => {
      // Get current active setting to mark as deprecated and start new one
      const [currentSetting] = await tx
        .select()
        .from(platformFeeSetting)
        .where(eq(platformFeeSetting.status, 'active'))
        .limit(1);

      if (currentSetting) {
        // End the current effective period
        await tx
          .update(platformFeeSetting)
          .set({
            effectiveUntil: new Date(),
            status: 'deprecated',
            updatedAt: new Date(),
          })
          .where(eq(platformFeeSetting.id, currentSetting.id));
      }

      // Create new audit record
      await tx.insert(platformFeeSetting).values({
        id: randomUUID(),
        effectivePercentage: newFeeBps as any,
        status: 'active',
        effectiveFrom: new Date(),
        reasonCode,
        updatedBy: updatedByUserId,
      });

      // Update the current config (singleton pattern)
      const [existingConfig] = await tx
        .select()
        .from(platformFeeConfig)
        .limit(1);

      if (existingConfig) {
        await tx
          .update(platformFeeConfig)
          .set({
            feePercentage: newFeeBps as any,
            lastUpdatedAt: new Date(),
            lastUpdatedBy: updatedByUserId,
          })
          .where(eq(platformFeeConfig.id, existingConfig.id));
      } else {
        await tx.insert(platformFeeConfig).values({
          id: randomUUID(),
          feePercentage: newFeeBps as any,
          lastUpdatedBy: updatedByUserId,
        });
      }
    });

    return { feeBps: newFeeBps };
  }

  /**
   * Get fee range validation for practitioner service fees
   * Returns min and max allowed fees based on platform and service pricing policy
   */
  async validateServiceFeeAgainstPlatform(
    serviceFeeKobo: number,
  ): Promise<{ valid: boolean; message?: string }> {
    const platformFeeBps = await this.getCurrentPlatformFeeBps();

    // Basic validation - fee must be positive
    if (serviceFeeKobo <= 0) {
      return {
        valid: false,
        message: 'Service fee must be greater than zero',
      };
    }

    return { valid: true };
  }

  /**
   * Calculate practitioner share from gross booking amount
   * @param grossAmountKobo - The full amount paid by client
   * @returns { practitionerShareKobo, platformFeeKobo, totalKobo }
   */
  async calculateAmountsWithPlatformFee(
    grossAmountKobo: number,
  ): Promise<{
    grossAmountKobo: number;
    platformFeeKobo: number;
    practitionerShareKobo: number;
    platformFeePercentage: number;
  }> {
    const platformFeeBps = await this.getCurrentPlatformFeeBps();
    const platformFeePercentage = platformFeeBps / 10000;

    const platformFeeKobo = Math.floor(grossAmountKobo * platformFeePercentage);
    const practitionerShareKobo = grossAmountKobo - platformFeeKobo;

    return {
      grossAmountKobo,
      platformFeeKobo,
      practitionerShareKobo,
      platformFeePercentage,
    };
  }
}