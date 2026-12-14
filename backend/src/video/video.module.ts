import { Module } from '@nestjs/common';
import { DailyService } from './daily.service';
import { VideoController } from './video.controller';
import { DatabaseModule } from '../database/database.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProviderHealthMonitorProcessor } from './provider-health-monitor.processor';

@Module({
  imports: [DatabaseModule, NotificationsModule],
  controllers: [VideoController],
  providers: [DailyService, ProviderHealthMonitorProcessor],
  exports: [DailyService],
})
export class VideoModule {}
