import { authSchema } from '../auth/auth.schema';
import { auditSchema } from '../audit/audit.schema';
import { bookingSchema } from '../bookings/booking.schema';
import { catalogSchema } from '../catalog/catalog.schema';
import { notificationSchema } from '../notifications/notification.schema';
import { operationsSchema } from '../operations/operations.schema';
import { paymentSchema } from '../payments/payment.schema';
import { payoutSchema } from '../payouts/payout.schema';
import { recommendationSchema } from '../recommendations/recommendation.schema';
import { reviewSchema } from '../reviews/review.schema';
import { sessionSchema } from '../sessions/session.schema';
import { settingsSchema } from '../settings/settings.schema';
import { testingSchema } from '../testing/testing.schema';

export const databaseSchema = {
  ...authSchema,
  ...auditSchema,
  ...bookingSchema,
  ...catalogSchema,
  ...paymentSchema,
  ...sessionSchema,
  ...settingsSchema,
  ...testingSchema,
  ...reviewSchema,
  ...recommendationSchema,
  ...payoutSchema,
  ...operationsSchema,
  ...notificationSchema,
};
