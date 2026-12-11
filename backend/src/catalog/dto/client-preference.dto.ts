import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const SupportedLanguages = ['en', 'pcm', 'yo', 'ig', 'ha'] as const;

export const ClientPreferenceSchema = z.object({
  needCodes: z.array(z.string()).optional().default([]),
  languageCodes: z.array(z.enum(SupportedLanguages)).optional().default([]),
  sessionFormats: z.array(z.string()).optional().default([]),
  preferredWeekdays: z
    .array(z.number().int().min(0).max(6))
    .optional()
    .default([]),
  budgetMinKobo: z.number().int().nonnegative().optional().nullable(),
  budgetMaxKobo: z.number().int().nonnegative().optional().nullable(),
  serviceIds: z.array(z.string().uuid()).optional().default([]),
});

export class ClientPreferenceDto extends createZodDto(ClientPreferenceSchema) {}

export const UpdateClientPreferenceSchema = ClientPreferenceSchema.partial();

export class UpdateClientPreferenceDto extends createZodDto(
  UpdateClientPreferenceSchema,
) {}
