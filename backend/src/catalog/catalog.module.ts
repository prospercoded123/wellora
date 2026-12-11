import { Module } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { CatalogController } from './catalog.controller';
import { AuthModule } from '../auth/auth.module';
import { DatabaseModule } from '../database/database.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuditModule } from '../audit/audit.module';
import { CacheService } from './services/cache.service';
import { RankingService } from './services/ranking.service';
import { AvailabilitySlotCalculatorService } from './services/availability-slot-calculator.service';
import { ReviewerRankingService } from './services/reviewer-ranking.service';

@Module({
  imports: [DatabaseModule, AuthModule, NotificationsModule, AuditModule],
  providers: [
    CatalogService,
    CacheService,
    RankingService,
    AvailabilitySlotCalculatorService,
    ReviewerRankingService,
  ],
  controllers: [CatalogController],
  exports: [CatalogService, RankingService, ReviewerRankingService],
})
export class CatalogModule {}
