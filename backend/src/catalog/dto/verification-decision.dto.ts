import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const VerificationItemDecisionSchema = z.object({
  checklistItemId: z.string().uuid(),
  evidenceDocumentId: z.string().uuid().optional(),
  result: z.enum(['verified', 'missing', 'rejected', 'not_applicable']),
  reviewNote: z.string().optional(),
});

export const VerificationDecisionSchema = z.object({
  decision: z.enum([
    'approved',
    'more_evidence_requested',
    'rejected',
    'suspended',
    'reactivated',
  ]),
  reason: z.string().min(1),
  licenceExpiresOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(), // ISO date string
  nextReviewOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(), // ISO date string
  checklistVersion: z.string().min(1),
  items: z.array(VerificationItemDecisionSchema),
});

export class VerificationDecisionDto extends createZodDto(
  VerificationDecisionSchema,
) {}
