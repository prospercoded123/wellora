import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Inject } from '@nestjs/common';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { SettingsService } from './settings.service';
import { platformFeeConfig } from './settings.schema';

class UpdatePlatformFeeDto {
  feeBps!: number;
  reasonCode?: string;
}

@Controller({
  path: 'settings',
  version: '1',
})
export class SettingsController {
  constructor(
    private readonly settingsService: SettingsService,
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
  ) {}

  @Get('platform-fee')
  @Roles('admin')
  @UseGuards(RolesGuard)
  async getPlatformFee() {
    const [config] = await this.db
      .select()
      .from(platformFeeConfig)
      .limit(1);

    if (!config) {
      // Return default if no config exists
      return {
        feePercentage: 1500, // 15%
        platformFeeBps: 1500,
        message: 'Using default platform fee',
      };
    }

    return {
      feeBps: config.feePercentage,
      platformFeeBps: config.feePercentage,
    };
  }

  @Patch('platform-fee')
  @Roles('admin')
  @UseGuards(RolesGuard)
  async updatePlatformFee(
    @Body() dto: UpdatePlatformFeeDto,
    @Req() req: { user: { id: string; role: string } },
  ) {
    if (req.user.role !== 'admin') {
      throw new UnauthorizedException('Only admins can update platform fee');
    }

    const result = await this.settingsService.updatePlatformFee(
      dto.feeBps,
      req.user.id,
      dto.reasonCode,
    );

    return { success: true, feeBps: result.feeBps };
  }
}