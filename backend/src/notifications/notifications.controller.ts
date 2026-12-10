import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import { z } from 'zod';
import type { AuthSession } from '../auth/auth.service';
import { Authenticated } from '../auth/decorators/authenticated.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { NotificationsService } from './notifications.service';

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});

@Controller('v1/notifications')
@Authenticated()
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthSession['user'],
    @Query() query: Record<string, string | undefined>,
  ) {
    const parsed = listQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException();
    }
    return this.notificationsService.listForUser(
      user.id,
      parsed.data.limit,
      parsed.data.offset,
    );
  }

  @Patch(':id/read')
  markRead(
    @CurrentUser() user: AuthSession['user'],
    @Param('id') notificationId: string,
  ) {
    return this.notificationsService.markRead(user.id, notificationId);
  }
}
