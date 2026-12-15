import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const RecordOutcomeSchema = z.object({
  outcome: z.enum([
    'completed',
    'client_no_show',
    'practitioner_no_show',
    'technical_failure',
    'needs_review',
  ]),
  reasonCode: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export class RecordOutcomeDto extends createZodDto(RecordOutcomeSchema) {}
