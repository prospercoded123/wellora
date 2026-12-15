import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const JoinSessionSchema = z.object({
  role: z.enum(['client', 'practitioner']),
});

export class JoinSessionDto extends createZodDto(JoinSessionSchema) {}
