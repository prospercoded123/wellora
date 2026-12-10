import { Module } from '@nestjs/common';
import { EmailQueueService } from '../jobs/queue/email-queue.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

@Module({
  controllers: [NotificationsController],
  providers: [EmailQueueService, NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
