import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const CreateAvailabilityRuleSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  startLocal: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  endLocal: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  timezone: z.string().min(1),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // ISO date string
  effectiveUntil: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(), // ISO date string
  active: z.boolean().optional().default(true),
});

export class CreateAvailabilityRuleDto extends createZodDto(
  CreateAvailabilityRuleSchema,
) {}

export const UpdateAvailabilityRuleSchema = z.object({
  startLocal: z
    .string()
    .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .optional(),
  endLocal: z
    .string()
    .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .optional(),
  timezone: z.string().min(1).optional(),
  effectiveFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  effectiveUntil: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable(),
  active: z.boolean().optional(),
});

export class UpdateAvailabilityRuleDto extends createZodDto(
  UpdateAvailabilityRuleSchema,
) {}

export const AvailabilityExceptionKind = ['block', 'override'] as const;

export const CreateAvailabilityExceptionSchema = z.object({
  kind: z.enum(AvailabilityExceptionKind),
  startsAt: z.string().transform((s) => new Date(s)),
  endsAt: z.string().transform((s) => new Date(s)),
  reason: z.string().optional(),
});

export class CreateAvailabilityExceptionDto extends createZodDto(
  CreateAvailabilityExceptionSchema,
) {}

export const UpdateAvailabilityExceptionSchema = z.object({
  kind: z.enum(AvailabilityExceptionKind).optional(),
  startsAt: z
    .string()
    .transform((s) => new Date(s))
    .optional(),
  endsAt: z
    .string()
    .transform((s) => new Date(s))
    .optional(),
  reason: z.string().optional(),
});

export class UpdateAvailabilityExceptionDto extends createZodDto(
  UpdateAvailabilityExceptionSchema,
) {}
