import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { z } from 'zod';
import { AuthSession } from '../auth/auth.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { AuditService } from './audit.service';

const querySchema = z.object({
  actorUserId: z.string().trim().min(1).max(100).optional(),
  action: z.string().trim().min(1).max(80).optional(),
  resourceType: z.string().trim().min(1).max(80).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});

@Controller('v1/admin/audit-log')
@Roles('admin')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  async search(
    @CurrentUser() actor: AuthSession['user'],
    @Query() query: Record<string, string | undefined>,
  ) {
    const parsed = querySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException({
        error: {
          code: 'INVALID_AUDIT_QUERY',
          message: 'The audit log search filters are invalid',
        },
      });
    }

    await this.auditService.recordSensitiveRead(actor, 'audit_log');
    return this.auditService.list(parsed.data);
  }
}
