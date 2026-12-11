import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const NotificationTypeSchema = z.enum([
  'account_update',
  'verification_update',
  'invitation_sent',
  'booking_update',
  'booking_reminder',
  'payment_update',
  'refund_update',
  'recurring_payment_failed',
  'new_message',
  'licence_expiry',
  'test_completion',
  'review_prompt',
]);

export const NotificationChannelSchema = z.enum(['email', 'in_app']);

export const NotificationPreferenceSchema = z.object({
  type: NotificationTypeSchema,
  channel: NotificationChannelSchema,
  enabled: z.boolean(),
});

export class NotificationPreferenceDto extends createZodDto(
  NotificationPreferenceSchema,
) {}

export const BatchUpdateNotificationPreferencesSchema = z.object({
  preferences: z.array(NotificationPreferenceSchema),
});

export class BatchUpdateNotificationPreferencesDto extends createZodDto(
  BatchUpdateNotificationPreferencesSchema,
) {}
