import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const LanguageCodeSchema = z.enum(['en', 'pcm', 'yo', 'ig', 'ha']);

export const UpdateProfileSchema = z.object({
  bio: z.string().optional().nullable(),
  photoUrl: z.string().optional().nullable(),
  sessionLanguages: z
    .array(LanguageCodeSchema)
    .optional()
    .nullable()
    .refine((val) => val === null || val === undefined || val.length <= 5, {
      message: 'Maximum 5 languages allowed',
    }),
});

export class UpdateProfileDto extends createZodDto(UpdateProfileSchema) {}
