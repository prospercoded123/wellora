import { Module } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { CatalogController } from './catalog.controller';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuditModule } from '../audit/audit.module';
import { FilesModule } from '../files/files.module';
import { CacheService } from './services/cache.service';
import { RankingService } from './services/ranking.service';
import { AvailabilitySlotCalculatorService } from './services/availability-slot-calculator.service';
import { ReviewerRankingService } from './services/reviewer-ranking.service';
import { S3FileStorageService } from '../files/s3-file-storage.service';
import { FILE_STORAGE } from './interfaces/file-storage.interface';

@Module({
  imports: [DatabaseModule, AuthModule, NotificationsModule, AuditModule, FilesModule],
  providers: [
    CatalogService,
    S3FileStorageService,
    {
      provide: FILE_STORAGE,
      useExisting: S3FileStorageService,
    },
    CacheService,
    RankingService,
    AvailabilitySlotCalculatorService,
    ReviewerRankingService,
  ],
  controllers: [CatalogController],
  exports: [CatalogService, RankingService, ReviewerRankingService],
})

export class CatalogModule {
  constructor(
    private readonly catalogService: CatalogService,
    private readonly fileStorage: S3FileStorageService,
  ) {
    this.catalogService.setFileStorage(fileStorage);
  }
}
