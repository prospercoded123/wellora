import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const CreatePractitionerInvitationSchema = z.object({
  email: z.string().email(),
  profession: z.string().min(1),
});

export class CreatePractitionerInvitationDto extends createZodDto(
  CreatePractitionerInvitationSchema,
) {}

export const ResendInvitationSchema = z.object({});
export class ResendInvitationDto extends createZodDto(ResendInvitationSchema) {}

export const RevokeInvitationSchema = z.object({});
export class RevokeInvitationDto extends createZodDto(RevokeInvitationSchema) {}

export const AcceptInvitationSchema = z.object({
  token: z.string().min(1),
});

export class AcceptInvitationDto extends createZodDto(AcceptInvitationSchema) {}

export { VerificationDecisionDto } from './verification-decision.dto';
