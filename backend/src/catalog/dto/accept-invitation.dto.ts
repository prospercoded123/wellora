import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const AcceptInvitationSchema = z.object({
  token: z.string().uuid(),
});

export class AcceptInvitationDto
  extends createZodDto(AcceptInvitationSchema)
{}