import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const CreateSessionSchema = z.object({
  practitionerId: z.string().uuid(),
  serviceId: z.string().uuid(),
  startsAt: z.string().datetime(),
  clientNotes: z.string().optional().nullable(),
});

export class CreateSessionDto extends createZodDto(CreateSessionSchema) {}
