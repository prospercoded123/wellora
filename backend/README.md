# Wellora API

The Wellora API is a NestJS service for authentication, Neon PostgreSQL data access, Firebase authentication, session booking, payments, and platform administration.

## Directory Structure

```text
src/
├── auth/                # Firebase authentication and user management
│   ├── auth.controller.ts    # Auth endpoints (profile, session)
│   ├── auth.service.ts       # Firebase token verification
│   ├── roles.guard.ts      # RBAC guard
│   └── roles.decorator.ts  # @Roles decorator
│
├── database/              # Database configuration and schemas
│   ├── database.schema.ts  # Schema exports aggregator
│   ├── database.module.ts  # Drizzle ORM provider
│   └── database.constants.ts # Injection tokens
│
├── bookings/              # Session booking logic
│   ├── bookings.controller.ts
│   ├── bookings.service.ts
│   └── booking.schema.ts
│
├── payments/              # Payment processing (Paystack integration)
│   ├── payments.controller.ts
│   ├── payments.service.ts   # Creates payment intents, handles webhooks
│   └── payment.schema.ts     # payment, paymentAllocation, refund tables
│
├── settings/              # Admin configuration (NEW: M2-T6.2)
│   ├── settings.controller.ts  # /api/v1/settings/platform-fee endpoints
│   ├── settings.service.ts     # Platform fee management
│   └── settings.schema.ts      # platformFeeConfig, platformFeeSetting tables
│
├── sessions/              # Video sessions
│   ├── sessions.controller.ts
│   ├── sessions.service.ts
│   └── session.schema.ts
│
├── reviews/               # Rating and review system
├── notifications/         # In-app notifications
├── catalog/               # Practitioner services and profiles
├── payouts/               # Payout processing
└── audit/                 # Audit logging

## Setup

```bash
npm install
cp .env.example .env
```

Update `.env` with the PostgreSQL and Firebase settings described in `.env.example`, then apply the migrations:

```bash
npm run db:migrate
```

Start the API in development mode:

```bash
npm run start:dev
```

The API runs at `http://localhost:3000` and requires a reachable `DATABASE_URL` before it starts.

## Firebase authentication

The frontend signs users in with Firebase and sends the Firebase ID token as `Authorization: Bearer <id-token>`. The API verifies the token with Firebase Admin.

Configure `FIREBASE_PROJECT_ID` and either:

- `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`, or
- `GOOGLE_APPLICATION_CREDENTIALS` for Application Default Credentials.

## Rate limiting

Every `/v1` request is limited by client IP using Redis. Authenticated requests and profile synchronization are also limited by Firebase UID. Defaults are 120 requests per IP and 60 per Firebase UID per 60 seconds; configure `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_IP_MAX`, and `RATE_LIMIT_USER_MAX` to change them. Requests fail with `503` if Redis is unavailable, rather than silently bypassing the limits.

Set `TRUST_PROXY_HOPS` to the number of trusted reverse proxies in front of the API. The default assumes one trusted proxy; do not expose the API directly with forwarded-header trust enabled.

## Account deletion

`GET /v1/auth/account/deletion-info` returns the deletion scope for the client to review. `DELETE /v1/auth/account` requires an authenticated client and `{ "confirm": true }`; it returns `202` with a request ID. The worker processes the durable PostgreSQL request, deletes the Firebase identity, and removes the current profile, sessions, auth tokens, and in-app notifications. Failures are retried.

Upcoming bookings and active schedules must register blockers with `AccountDeletionService` and clear them when they end or are cancelled. Those feature tables and financial/chat/test data do not exist yet; their future milestones must register deletion/anonymisation steps before those data types are introduced. Audit log entries remain for the configured retention period.

## Gmail SMTP and Redis

Email jobs use BullMQ with Redis and are sent by the separate worker process. Set `REDIS_URL`, `GMAIL_SMTP_USER`, `GMAIL_SMTP_APP_PASSWORD`, and `SMTP_DAILY_ATTEMPT_LIMIT` in `.env`. Use a Google App Password, not the account password; the daily attempt limit should be set below the quota for the selected Google account.

Build the backend, then run the worker in a separate terminal:

```bash
npm run build
npm run worker
```

The worker also needs `DATABASE_URL` and Firebase Admin credentials to process account-deletion requests.

## Observability

Set `SENTRY_DSN` to enable scrubbed error reporting for the API and worker. If it is unset, both services log a warning and continue without Sentry. Events omit request data, headers, breadcrumbs, extras, and error messages; only an authenticated user ID may be attached.

The API and worker write structured Pino logs. Sensitive request fields are redacted; set `LOG_LEVEL` to adjust verbosity. `GET /health` checks the API's database connection and can be used by an external uptime monitor.

The worker logs email queue depth every minute, warns when a job has waited for 10 minutes, and alerts when Redis memory reaches 70% of its configured limit. If Redis does not report a memory limit, set `REDIS_MEMORY_LIMIT_BYTES`. Route the worker's structured warning logs to the deployment platform's alerting system.

The API exposes:

- `POST /v1/auth/profile` - creates or updates the user's Neon profile.
- `GET /v1/auth/session` - returns the authenticated profile and role.
- `GET /v1/auth/account/deletion-info` - describes the current account-deletion scope.
- `DELETE /v1/auth/account` - queues account deletion after explicit confirmation.
- `GET /health` - reports healthy only when PostgreSQL is reachable.

## Database commands

```bash
npm run db:generate
npm run db:migrate
npm run db:studio
```

## Available Endpoints

### Authentication

- `GET /v1/auth/session` - Returns the authenticated user's profile and role.

### Client Profile Management

- `GET /v1/auth/profile` - Retrieves the authenticated client's profile.
- `PATCH /v1/auth/profile` - Updates the authenticated client's profile (bio, photo URL).
- `PATCH /v1/auth/contact-detail` - Updates contact details (phone number).

### Client Preferences

- `GET /v1/auth/preferences` - Retrieves client's matching preferences.
- `PATCH /v1/auth/preferences` - Updates client's matching preferences.

### Practitioner Directory

- `GET /v1/practitioners` - Search and filter practitioners (specialty, language, fee range, availability).

### Notification Preferences

- `GET /v1/auth/notification-preferences` - Retrieves user's notification preferences.
- `PATCH /v1/auth/notification-preferences` - Updates notification preferences (batch update for email/in-app channels).

### Sessions

- `POST /v1/clients/me/sessions` - Creates a new session booking.
- `GET /v1/clients/me/sessions` - Lists the authenticated client's sessions (paginated, optional status filter).
- `PATCH /v1/clients/me/sessions/:id/cancel` - Cancels a client's session booking.
- `GET /v1/practitioners/me/sessions` - Lists the authenticated practitioner's sessions with client details (paginated, optional status filter).

### Notifications

- `GET /v1/auth/notifications` - Lists user's in-app notifications (paginated).
- `PATCH /v1/auth/notifications/:id/read` - Marks a notification as read.

### Admin Settings (M2-T6.2: Platform Fee)

- `GET /v1/settings/platform-fee` - Get current platform fee percentage (admin only)
- `PATCH /v1/settings/platform-fee` - Update platform fee percentage (admin only)

**Platform Fee Feature:**
- Admin-configurable fee percentage (in basis points) deducted from practitioner earnings
- Default: 15% (1500 bps) if no config exists
- Stored in `platform_fee_config` (singleton) with audit trail in `platform_fee_setting`
- Applied during payment creation: `practitionerShare = grossAmount - platformFee - merchantFee`

## Database Models

### User Profile (`profiles`)
- Basic user information (email, role, timestamps)
- Role-based access (client, practitioner, admin)

### Client Profile (`clientProfile`)
- `bio` - Text biography
- `photoUrl` - Profile image URL
- `sessionLanguages` - Array of language codes the practitioner speaks

### Practitioner Specialties (`specialties`)
- Practitioner fields/areas of expertise

### Notifications (`notifications`)
- In-app notification records
- Supports 13 notification types for bookings, payments, and system events

### Notification Preferences (`notificationPreference`)
- Per-user preference for each notification type and channel
- Defaults to enabled when no preference exists

## Notification Infrastructure

The notification system supports the following types:

| Type | When Used |
|------|-----------|
| `account_update` | Account changes (profile updates, deletion) |
| `verification_update` | Email/phone verification status |
| `invitation_sent` | Practitioner invitation emails |
| `booking_update` | Session created, updated, or cancelled |
| `booking_reminder` | 24-hour session reminder |
| `payment_update` | Payment processed or failed |
| `refund_update` | Refund status changes |
| `recurring_payment_failed` | Subscription payment failure |
| `new_message` | New message received |
| `licence_expiry` | Practitioner license expiration |
| `test_completion` | Test completed notification |
| `review_prompt` | Request for practitioner review |

Integration point: Call `notificationsService.send({userId, type, resourceType, resourceId})` from booking or payment workflows to dispatch notifications respecting user preferences.

## Tests

See [TESTING.md](./TESTING.md) for focused, unit, end-to-end, watch-mode, and coverage commands.

```bash
npm test
npm run test:e2e
npm run test:cov
```

See [M1-PROGRESS.md](./M1-PROGRESS.md) for observability, web shell, and account-settings progress.
See [M3-PROGRESS.md](./M3-PROGRESS.md) for profile management, directory, and notifications progress.
See [M4-PROGRESS.md](./M4-PROGRESS.md) for booking flow and upcoming features progress.

---

## Current Milestone: M4 - Booking Flow

**Completed in M4:**
- Session booking creation endpoint (`POST /v1/clients/me/sessions`)
- Session management (list, cancel - client-owned endpoints)
- Booking conflict detection
- Cancellation policy enforcement
- Refund calculation for cancellations (pending: integration with payment system)

**Upcoming:**
- Payment processing integration
- Review/rating system
- Messaging system