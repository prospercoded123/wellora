import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const GetPresignedUploadUrlSchema = z.object({
  documentType: z.string().min(1),
  contentType: z
    .string()
    .regex(
      /^application\/(pdf|json)$|^image\/(jpeg|png)$/i,
      'Invalid content type',
    ),
  sizeBytes: z.number().int().min(1).max(10_485_760), // 10MB max
});

export class GetPresignedUploadUrlDto extends createZodDto(
  GetPresignedUploadUrlSchema,
) {}

export const ConfirmUploadSchema = z.object({
  documentType: z.string().min(1),
  contentType: z
    .string()
    .regex(
      /^application\/(pdf|json)$|^image\/(jpeg|png)$/i,
      'Invalid content type',
    ),
  sizeBytes: z.number().int().min(1).max(10_485_760),
  sha256: z.string().length(64, 'SHA-256 hash must be 64 characters'),
});

export class ConfirmUploadDto extends createZodDto(ConfirmUploadSchema) {}

// Allowed document types by profession
export const ALLOWED_DOCUMENT_TYPES: Record<string, string[]> = {
  psychologist: [
    'mrtb_license',
    'mrtb_certification',
    'continuing_education',
    'specialization_certificate',
  ],
  occupational_therapist: [
    'mrtb_license',
    'mrtb_certification',
    'continuing_education',
    'specialization_certificate',
  ],
};

export function isAllowedDocumentType(
  profession: string,
  documentType: string,
): boolean {
  const allowed = ALLOWED_DOCUMENT_TYPES[profession] ?? [];
  return allowed.includes(documentType);
}
