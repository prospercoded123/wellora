import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { AuthService } from './auth.service';

const profileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  preferredLanguage: z.string().trim().min(1).max(50).optional(),
  ageConfirmed: z.literal(true),
  termsAcceptedAt: z.iso.datetime(),
  termsVersion: z.string().trim().min(1).max(50),
});

@Controller('v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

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
}
