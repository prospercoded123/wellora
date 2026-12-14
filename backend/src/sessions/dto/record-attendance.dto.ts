import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const RecordAttendanceSchema = z.object({
  providerEventId: z.string().min(1, 'Provider event ID is required'),
  eventType: z.enum(['joined', 'left']),
  occurredAt: z.coerce.date().optional(),
});

export class RecordAttendanceDto extends createZodDto(RecordAttendanceSchema) {}
