import { Module } from '@nestjs/common';
import { AccountDeletionService } from '../auth/account-deletion.service';
import { FirebaseAdminService } from '../auth/firebase-admin.service';
import { DatabaseModule } from '../database/database.module';
import { AccountDeletionProcessor } from './account-deletion.processor';

@Module({
  imports: [DatabaseModule],
  providers: [
    AccountDeletionService,
    FirebaseAdminService,
    AccountDeletionProcessor,
  ],
})
export class WorkerModule {}
