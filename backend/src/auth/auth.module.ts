import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { DatabaseModule } from '../database/database.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { FirebaseAdminService } from './firebase-admin.service';
import { OwnershipService } from './ownership.service';
import { RolesGuard } from './roles.guard';

@Global()
@Module({
  imports: [DatabaseModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    FirebaseAdminService,
    OwnershipService,
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AuthService, OwnershipService],
})
export class AuthModule {}
