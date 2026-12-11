import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const ContactDetailSchema = z.object({
  contactPhone: z.string().optional().nullable(),
});

export class ContactDetailDto extends createZodDto(ContactDetailSchema) {}

export const UpdateContactDetailSchema = z.object({
  contactPhone: z
    .string()
    .optional()
    .nullable()
    .refine(
      (val) =>
        val === null || val === undefined || /^\+?[0-9]{10,15}$/.test(val),
      { message: 'Invalid phone number format' },
    ),
});

export class UpdateContactDetailDto extends createZodDto(
  UpdateContactDetailSchema,
) {}
