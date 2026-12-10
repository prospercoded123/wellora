import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import {
  AccountDeletionService,
  ACCOUNT_DELETION_SCOPE,
} from './account-deletion.service';
import { Authenticated } from './decorators/authenticated.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { AuthService } from './auth.service';
import type { AuthSession } from './auth.service';

const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  preferredLanguage: z.string().trim().min(1).max(50).optional(),
  ageConfirmed: z.literal(true),
  termsAcceptedAt: z.iso.datetime(),
  termsVersion: z.string().trim().min(1).max(50),
});
const deleteAccountSchema = z.object({ confirm: z.literal(true) });

@Controller('v1/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly accountDeletionService: AccountDeletionService,
  ) {}

  @Post('profile')
  @HttpCode(200)
  async createProfile(@Req() request: Request, @Body() body: unknown) {
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        error: {
          code: 'INVALID_PROFILE',
          message: 'Invalid profile details or required consent missing',
        },
      });
    }

    return this.authService.createProfile(
      request.headers.authorization,
      parsed.data,
    );
  }

  @Get('session')
  async getSession(@Req() request: Request) {
    const session = await this.authService.getSession(
      request.headers.authorization,
    );

    if (!session) {
      throw new UnauthorizedException({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'A verified Firebase account and Neon profile are required',
        },
      });
    }

    return session;
  }

  @Get('account/deletion-info')
  @Authenticated()
  getAccountDeletionInfo() {
    return ACCOUNT_DELETION_SCOPE;
  }

  @Delete('account')
  @Authenticated()
  @HttpCode(202)
  async deleteAccount(
    @CurrentUser() user: AuthSession['user'],
    @Body() body: unknown,
  ) {
    const parsed = deleteAccountSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        error: {
          code: 'ACCOUNT_DELETION_CONFIRMATION_REQUIRED',
          message: 'Confirm account deletion to continue',
        },
      });
    }

    return this.accountDeletionService.requestDeletion(user);
  }
}
