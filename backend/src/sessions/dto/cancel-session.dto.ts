import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const CancelSessionSchema = z.object({
  reasonCode: z.string().optional().nullable(),
  reasonText: z.string().optional().nullable(),
});

export class CancelSessionDto extends createZodDto(CancelSessionSchema) {}
