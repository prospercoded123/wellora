import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const CreatePractitionerServiceSchema = z.object({
  serviceId: z.string().uuid(),
  feeKobo: z.number().int().positive(),
  durationMinutes: z.number().int().positive(),
  testInstrumentVersionId: z.string().uuid().optional(),
});

export class CreatePractitionerServiceDto extends createZodDto(
  CreatePractitionerServiceSchema,
) {}

export const UpdatePractitionerServiceSchema = z.object({
  feeKobo: z.number().int().positive().optional(),
  durationMinutes: z.number().int().positive().optional(),
  testInstrumentVersionId: z.string().uuid().optional().nullable(),
  active: z.boolean().optional(),
});

export class UpdatePractitionerServiceDto extends createZodDto(
  UpdatePractitionerServiceSchema,
) {}

export const LinkSpecialtySchema = z.object({
  specialtyId: z.string().uuid(),
});

export class LinkSpecialtyDto extends createZodDto(LinkSpecialtySchema) {}
