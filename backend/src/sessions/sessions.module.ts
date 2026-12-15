import { Module } from '@nestjs/common';
import { SessionsService } from './sessions.service';
import { SessionsController } from './sessions.controller';
import { MessagesController } from './messages.controller';
import { MessagingService } from './messaging.service';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { CatalogModule } from '../catalog/catalog.module';
import { PaymentsModule } from '../payments/payments.module';
import { VideoModule } from '../video/video.module';
import { FilesModule } from '../files/files.module';
import { Inject } from '@nestjs/common';
import type { FileStorage } from '../catalog/interfaces/file-storage.interface';
import { FILE_STORAGE } from '../catalog/interfaces/file-storage.interface';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    NotificationsModule,
    CatalogModule,
    PaymentsModule,
    VideoModule,
    FilesModule,
  ],
  providers: [
    SessionsService,
    MessagingService,
  ],
  controllers: [SessionsController, MessagesController],
  exports: [SessionsService, MessagingService],
})
export class SessionsModule {
  constructor(
    private readonly messagingService: MessagingService,
    @Inject(FILE_STORAGE) fileStorage: FileStorage,
  ) {
    this.messagingService.setFileStorage(fileStorage);
  }
}