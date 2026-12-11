import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const SupportedLanguages = ['en', 'pcm', 'yo', 'ig', 'ha'] as const;

export const ServiceTypeSchema = z.enum([
  'psychology',
  'occupational_therapy',
  'online_test',
]);

export const PractitionerFilterSchema = z.object({
  serviceType: ServiceTypeSchema.optional(),
  specialtyIds: z.array(z.string().uuid()).optional().default([]),
  languageCodes: z.array(z.enum(SupportedLanguages)).optional().default([]),
  availabilityWindowStart: z.string().datetime().optional(),
  availabilityWindowEnd: z.string().datetime().optional(),
  clientTimezone: z.string().optional(),
  feeMinKobo: z.number().int().nonnegative().optional(),
  feeMaxKobo: z.number().int().nonnegative().optional(),
  onlyPublished: z.boolean().optional().default(true),
  page: z.number().int().positive().optional().default(1),
  limit: z.number().int().positive().max(50).optional().default(20),
});

export class PractitionerFilterDto extends createZodDto(
  PractitionerFilterSchema,
) {}

export const PractitionerSearchResultSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  name: z.string(),
  profession: z.string(),
  bio: z.string().nullable(),
  timezone: z.string(),
  status: z.string(),
  languages: z.array(z.string()),
  specialties: z.array(z.string()),
  services: z.array(
    z.object({
      id: z.string().uuid(),
      serviceId: z.string().uuid(),
      serviceCode: z.string(),
      serviceName: z.string(),
      serviceType: z.string(),
      feeKobo: z.number(),
      durationMinutes: z.number(),
    }),
  ),
  nextAvailableSlot: z
    .object({
      startsAt: z.string().datetime(),
      endsAt: z.string().datetime(),
    })
    .nullable(),
});

export class PractitionerSearchResultDto extends createZodDto(
  PractitionerSearchResultSchema,
) {}

export const PaginatedPractitionersSchema = z.object({
  data: z.array(PractitionerSearchResultSchema),
  meta: z.object({
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    total: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});

export class PaginatedPractitionersDto extends createZodDto(
  PaginatedPractitionersSchema,
) {}
