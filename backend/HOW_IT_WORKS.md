# How It Works: Wellora Backend Architecture

This document explains the key architectural patterns and data flows in the Wellora backend.

## Request Flow

### Authentication
1. Frontend sends requests with Firebase ID token in `Authorization: Bearer <id-token>` header
2. `RolesGuard` extracts the UID from the token via Firebase Admin SDK
3. Token verification happens in middleware before controller execution
4. `CurrentUser` decorator provides `user.id` and `user.role` to controllers

### Session Booking Flow

```
Client POST /v1/clients/me/sessions
       ↓
SessionsController.createSession()
       ↓
SessionsService.createSession()
       ├── Validate client exists & active
       ├── Validate practitioner exists & approved
       ├── Validate service is active for practitioner
       ├── Check for booking conflicts (time overlap)
       ├── Create booking record (status: 'held')
       ├── Create bookingEvent audit record
       ├── Create payment intent (transitions to 'awaiting_payment')
       │   ├── Create payment record (status: 'pending')
       │   ├── Calculate paymentAllocation:
       │   │   ├── platformFeeKobo = amount × (platformFeeBps ÷ 10000)
       │   │   ├── merchantFeeKobo = amount × 0.015 + 100 (Paystack)
       │   │   └── practitionerShareKobo = amount - platformFeeKobo - merchantFeeKobo
       │   ├── Update booking status to 'awaiting_payment'
       │   └── Create paymentEvent audit record
       ├── Queue notification to practitioner
       └── Return booking data with payment details
```

### Payment Confirmation Flow (Webhook)

```
Paystack → POST /v1/payments/webhook
       ↓
PaymentsController.handlePaystackWebhook()
       ├── Verify webhook signature
       ├── Parse charge event
       └── Process event type:
           
           charge.success:
               ├── Get payment by bookingId from metadata
               ├── Update payment to 'succeeded'
               ├── Update booking to 'confirmed'
               └── Create paymentEvent 'succeeded'

           charge.failed:
               ├── Get payment by bookingId from metadata
               ├── Update payment to 'failed'
               ├── Update booking back to 'held'
               └── Create paymentEvent 'failed'
```

### Session Cancellation Flow

```
Client PATCH /v1/clients/me/sessions/:id/cancel
       ↓
SessionsService.cancelSession()
       ├── Verify booking belongs to client
       ├── Check session hasn't started yet
       ├── Create bookingEvent (type: 'cancelled')
       ├── Check payment status:
       │
       │   succeeded:
       │       ├── Calculate refund (100% if >24h, 0% if <24h)
       │       ├── Create refundRequest (status: 'requested')
       │       └── Queue refund processing
       │
       │   pending:
       │       └── Mark payment as failed (no refund)
       │
       │   no payment:
       │       └── No action needed
       │
       ├── Update booking to 'cancelled'
       ├── Queue notification to practitioner
       └── Return cancellation result with refund info
```

## Database Architecture

### Core Tables

**Auth Tables** (`auth.schema.ts`)
- `user` - Core user identity with role (client/practitioner/admin)
- `profile` - Extended user information

**Booking Tables** (`bookings/booking.schema.ts`)
- `booking` - Core booking record with status, times, pricing
- `bookingEvent` - Audit trail of status changes

**Catalog Tables** (`catalog/catalog.schema.ts`)
- `practitionerService` - Links practitioners to services with fees
- `service` - Service definitions (therapy types, durations)
- `practitionerProfile` - Practitioner details (specialties, timezone)
- `clientProfile` - Client preferences

**Session Tables** (`sessions/session.schema.ts`)
- `videoRoom` - Integration with Daily.co for video calls
- `conversation` - Direct messaging between client & practitioner
- `message` - Messages within conversations
- `sessionOutcome` - Session completion/resolution states

**Payment Tables** (`payments/payment.schema.ts`)
- `payment` - Payment records with status (pending, succeeded, failed, refunded)
- `paymentAllocation` - Links payment to booking with fee breakdown:
  - `platformFeeKobo` - Admin-configurable platform fee (Fiverr-style)
  - `merchantFeeKobo` - Paystack processing fee (1.5% + ₦100)
  - `practitionerShareKobo` - Amount practitioner receives
- `paymentEvent` - Audit trail of payment status changes
- `refundRequest` - Refund requests with calculated amounts
- `refund` - Processed refunds with provider references

**Settings Tables** (`settings/settings.schema.ts`) - NEW (M2-T6.2)
- `platformFeeConfig` - Singleton table storing current active platform fee percentage
- `platformFeeSetting` - Audit trail of all fee changes (effective_from/until, reason, updated_by)

**Other Tables**
- `notifications` - In-app notification records
- `notificationPreference` - Per-user notification preferences
- `review` - Booking reviews and ratings

### Relationship Diagram

```
user (client_id) ──── clientProfile
user (practitioner_id) ── practitionerProfile
user (id) ←───────────── booking.clientId
practitionerProfile.id ← booking.practitionerId
booking.id ←──────────── bookingEvent.bookingId
booking.id ←──────────── videoRoom.bookingId (optional)
videoRoom.id ←───────── attendanceEvent.roomId
conversation.id ←────── message.conversationId
conversation.clientId ← user.id
conversation.practitionerId ← practitionerProfile.id
```

## Status Transitions

### Booking Status Enum
- `held` - Created, waiting for payment
- `awaiting_payment` - Payment required
- `confirmed` - Payment received, session scheduled
- `cancelled` - Cancelled by client or practitioner
- `completed` - Session finished successfully
- `no_show` - Client missed session
- `technical_failure` - Video/system issues
- `needs_review` - Requires admin attention

### Cancellation Logic
- Cancellations only allowed for bookings with `status = 'held'`
- Cannot cancel after session start time
- Creates `bookingEvent` with `eventType: 'cancelled'`
- Notifies practitioner via `booking_update` trigger

## Notification System

```typescript
notificationsService.send({
  userId: practitioner.userId,
  type: 'booking_update',
  resourceType: 'booking',
  resourceId: bookingId,
})
```

### Notification Types
- `booking_update` - Booking created/updated/cancelled
- `booking_reminder` - 24h before session
- `payment_update` - Payment processed/failed
- `new_message` - New message received

## Transaction Pattern

Use Drizzle ORM transactions for multi-table writes:

```typescript
const result = await this.db.transaction(async (tx) => {
  const [booking] = await tx.insert(booking).values({...}).returning();
  await tx.insert(bookingEvent).values({...});
  return booking;
});
```

This ensures atomicity - if any operation fails, all changes are rolled back.

## API Versioning

APIs are versioned via NestJS controller:
```typescript
@Controller({
  path: '',
  version: '1',
})
```

Access via `/v1/*` paths (set via `apiVersionHeader` in main.ts).

## Environment Variables

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Neon PostgreSQL connection |
| `FIREBASE_PROJECT_ID` | Firebase project |
| `FIREBASE_CLIENT_EMAIL` | Admin SDK auth |
| `FIREBASE_PRIVATE_KEY` | Admin SDK auth |
| `SENTRY_DSN` | Error tracking (optional) |
| `LOG_LEVEL` | Pino logging verbosity |
| `PAYSTACK_PUBLIC_KEY` | Paystack public key for frontend |
| `PAYSTACK_SECRET_KEY` | Paystack secret key for API |

## Key Patterns

1. **Chainable Queries**: Drizzle ORM uses `.select().from().where().orderBy().limit()`
2. **Zod DTOs**: Request validation via `createZodDto`
3. **Type Safety**: `$type<EnumType>()` for column types
4. **Audit Trail**: `bookingEvent` tracks all changes
5. **Soft State**: Use database triggers or scheduled jobs for cleanup