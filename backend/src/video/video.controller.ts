import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { DailyService } from './daily.service';

@Controller('video')
export class VideoController {
  constructor(private readonly dailyService: DailyService) {}

  @Get('health')
  @HttpCode(HttpStatus.OK)
  async healthCheck() {
    const healthy = await this.dailyService.healthCheck();
    return {
      provider: 'daily',
      healthy,
      timestamp: new Date().toISOString(),
    };
  }
}