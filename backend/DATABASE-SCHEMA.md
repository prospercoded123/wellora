# Wellora Backend Database Schema

This document maps all 78 PostgreSQL tables and their declared foreign-key
relationships. The canonical Drizzle exports are collected in
[database.schema.ts](./src/database/database.schema.ts); the full column
definitions, checks, and product-level invariants are in the linked domain
schemas and the [architecture schema catalogue](../prd/04-architecture.md).

## Conventions

- Unless noted otherwise, a table's primary key is `id uuid` with a
  `gen_random_uuid()` default.
- Relationship entries show `child.column -> parent.column [ON DELETE action]`.
- `CASCADE`, `SET NULL`, and `RESTRICT` are PostgreSQL foreign-key actions.
- Composite primary and foreign keys are written with all participating
  columns. A unique constraint may make a foreign-key relationship one-to-one;
  consult the linked schema for its exact uniqueness rule.
-   The catalogue's logical `app_user` entity is the existing physical table
  `user`. Its current profile shape retains `name`, `email_verified`,
  `age_confirmed`, and terms-acceptance fields; the legacy `password_hash` and
  `deletion_requested_at` columns remain for a non-destructive transition. The
  schema also retains the legacy `session` and `auth_token` tables; Firebase
  auth does not use these credential tables.

## Relationship index

### Identity and audit

Definitions: [auth.schema.ts](./src/auth/auth.schema.ts),
[audit.schema.ts](./src/audit/audit.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `user` | `id` | — |
| `session` | `id text` | `user_id -> user.id [CASCADE]` |
| `auth_token` | `id text` | `user_id -> user.id [CASCADE]` |
| `account_deletion_request` | `id` | `user_id -> user.id [SET NULL]` |
| `account_deletion_blocker` | `id` | `user_id -> user.id [CASCADE]` |
| `audit_log` | `id` | `actor_user_id -> user.id [SET NULL]` |

### Profiles, practitioner catalogue, and availability

Definitions: [catalog.schema.ts](./src/catalog/catalog.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `client_profile` | `id` | `user_id -> user.id [CASCADE]` |
| `client_preference` | `client_id` | `client_id -> client_profile.id [CASCADE]` |
| `client_preference_service` | `(client_id, service_id)` | `client_id -> client_profile.id [CASCADE]`; `service_id -> service.id [RESTRICT]` |
| `specialty` | `id` | — |
| `practitioner_profile` | `id` | `user_id -> user.id [CASCADE]` |
| `practitioner_language` | `(practitioner_id, language_code)` | `practitioner_id -> practitioner_profile.id [CASCADE]` |
| `practitioner_specialty` | `(practitioner_id, specialty_id)` | `practitioner_id -> practitioner_profile.id [CASCADE]`; `specialty_id -> specialty.id [RESTRICT]` |
| `service` | `id` | — |
| `test_instrument` | `id` | `active_version_id -> test_instrument_version.id [RESTRICT]` |
| `test_instrument_version` | `id` | `instrument_id -> test_instrument.id [RESTRICT]` |
| `practitioner_service` | `id` | `practitioner_id -> practitioner_profile.id [RESTRICT]`; `service_id -> service.id [RESTRICT]`; `test_instrument_version_id -> test_instrument_version.id [RESTRICT]` |
| `service_pricing_policy` | `id` | `service_id -> service.id [RESTRICT]`; `updated_by -> user.id [RESTRICT]` |
| `practitioner_invitation` | `id` | `invited_by -> user.id [RESTRICT]` |
| `evidence_document` | `id` | `practitioner_id -> practitioner_profile.id [RESTRICT]` |
| `verification_checklist_item` | `id` | — |
| `verification_record` | `id` | `practitioner_id -> practitioner_profile.id [RESTRICT]`; `reviewer_id -> user.id [RESTRICT]` |
| `verification_record_item` | `id` | `verification_record_id -> verification_record.id [CASCADE]`; `checklist_item_id -> verification_checklist_item.id [RESTRICT]`; `evidence_document_id -> evidence_document.id [SET NULL]` |
| `practitioner_payout_account` | `id` | `practitioner_id -> practitioner_profile.id [RESTRICT]`; `updated_by -> user.id [RESTRICT]` |
| `availability_rule` | `id` | `practitioner_id -> practitioner_profile.id [CASCADE]` |
| `availability_exception` | `id` | `practitioner_id -> practitioner_profile.id [CASCADE]`; `created_by -> user.id [RESTRICT]` |

`test_instrument.active_version_id` and
`test_instrument_version.instrument_id` form a deliberate cycle: an instrument
owns versions and may point to its active version. A practitioner service can
also pin a specific version.

### Booking and recurring schedules

Definitions: [booking.schema.ts](./src/bookings/booking.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `payment_method` | `id` | `user_id -> user.id [CASCADE]` |
| `recurring_schedule` | `id` | `client_id -> user.id [SET NULL]`; `practitioner_id -> practitioner_profile.id [RESTRICT]`; `practitioner_service_id -> practitioner_service.id [RESTRICT]`; `payment_method_id -> payment_method.id [SET NULL]` |
| `recurring_schedule_period` | `id` | `schedule_id -> recurring_schedule.id [RESTRICT]` |
| `booking` | `id` | `client_id -> user.id [SET NULL]`; `practitioner_id -> practitioner_profile.id [RESTRICT]`; `practitioner_service_id -> practitioner_service.id [RESTRICT]`; `schedule_id -> recurring_schedule.id [SET NULL]`; `schedule_period_id -> recurring_schedule_period.id [SET NULL]` |
| `booking_consent` | `booking_id` | `booking_id -> booking.id [CASCADE]`; `client_id -> user.id [SET NULL]` |
| `booking_event` | `id` | `booking_id -> booking.id [RESTRICT]`; `actor_id -> user.id [SET NULL]` |
| `recurring_schedule_event` | `id` | `schedule_id -> recurring_schedule.id [RESTRICT]`; `actor_id -> user.id [SET NULL]` |

Bookings keep historical references to their practitioner and service. Client
and payment-method links can be cleared; booking-event history is retained.
Overlap prevention and booking holds are transaction-level rules, not foreign
keys.

### Payments and refunds

Definitions: [payment.schema.ts](./src/payments/payment.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `payment` | `id` | `client_id -> user.id [SET NULL]`; `schedule_period_id -> recurring_schedule_period.id [RESTRICT]` |
| `payment_allocation` | `id` | `payment_id -> payment.id [RESTRICT]`; `booking_id -> booking.id [RESTRICT]` |
| `payment_attempt` | `id` | `payment_id -> payment.id [RESTRICT]` |
| `payment_event` | `id` | `payment_id -> payment.id [RESTRICT]` |
| `refund_request` | `id` | `payment_id -> payment.id [RESTRICT]`; `booking_id -> booking.id [SET NULL]`; `requested_by -> user.id [SET NULL]`; `decided_by -> user.id [SET NULL]` |
| `refund` | `id` | `refund_request_id -> refund_request.id [RESTRICT]`; `payment_id -> payment.id [RESTRICT]` |
| `refund_event` | `id` | `refund_id -> refund.id [RESTRICT]` |

Payment and refund records are retained for financial history. Provider
references and idempotency keys are unique where defined in the schema;
provider identifiers are not foreign keys.

### Payout ledger

Definitions: [payout.schema.ts](./src/payouts/payout.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `payout_policy` | `id` | `created_by -> user.id [RESTRICT]` |
| `payout_preference` | `practitioner_id` | `practitioner_id -> practitioner_profile.id [RESTRICT]` |
| `earning_ledger_entry` | `id` | `practitioner_id -> practitioner_profile.id [RESTRICT]`; `booking_id -> booking.id [RESTRICT]`; `refund_id -> refund.id [RESTRICT]` |
| `earning_stage` | `earning_entry_id` | `earning_entry_id -> earning_ledger_entry.id [RESTRICT]` |
| `earning_stage_event` | `id` | `earning_entry_id -> earning_ledger_entry.id [RESTRICT]` |
| `payout` | `id` | `practitioner_id -> practitioner_profile.id [RESTRICT]` |
| `payout_event` | `id` | `payout_id -> payout.id [RESTRICT]` |
| `payout_allocation` | `(payout_id, earning_entry_id)` | `payout_id -> payout.id [RESTRICT]`; `earning_entry_id -> earning_ledger_entry.id [RESTRICT]` |

Ledger and payout history is restricted from cascading deletion. The state
projection in `earning_stage` has one row per ledger entry; transitions are
appended to `earning_stage_event`.

### Sessions and messaging

Definitions: [session.schema.ts](./src/sessions/session.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `video_room` | `id` | `booking_id -> booking.id [RESTRICT]` |
| `attendance_event` | `id` | `room_id -> video_room.id [RESTRICT]` |
| `session_outcome` | `booking_id` | `booking_id -> booking.id [RESTRICT]`; `reviewed_by -> user.id [SET NULL]` |
| `conversation` | `id` | `client_id -> user.id [CASCADE]`; `practitioner_id -> practitioner_profile.id [RESTRICT]` |
| `conversation_booking` | `(conversation_id, booking_id)` | `conversation_id -> conversation.id [CASCADE]`; `booking_id -> booking.id [RESTRICT]` |
| `message` | `id` | `conversation_id -> conversation.id [CASCADE]`; `sender_id -> user.id [SET NULL]` |
| `message_report` | `id` | `message_id -> message.id [CASCADE]`; `reported_by -> user.id [SET NULL]`; `reviewed_by -> user.id [SET NULL]` |

### Testing and certificates

Definitions: [testing.schema.ts](./src/testing/testing.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `practitioner_test_approval` | `(practitioner_id, instrument_id)` | `practitioner_id -> practitioner_profile.id [RESTRICT]`; `instrument_id -> test_instrument.id [RESTRICT]`; `approved_by -> user.id [RESTRICT]` |
| `test_attempt` | `id` | `booking_id -> booking.id [CASCADE]`; `instrument_version_id -> test_instrument_version.id [RESTRICT]`; `client_id -> user.id [CASCADE]` |
| `test_consent` | `attempt_id` | `attempt_id -> test_attempt.id [CASCADE]`; `client_id -> user.id [SET NULL]` |
| `test_answer` | `id` | `attempt_id -> test_attempt.id [CASCADE]` |
| `certificate` | `id` | `attempt_id -> test_attempt.id [CASCADE]` |

### Reviews and moderation

Definitions: [review.schema.ts](./src/reviews/review.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `review` | `id` | `booking_id -> booking.id [RESTRICT]`; `client_id -> user.id [SET NULL]`; `practitioner_id -> practitioner_profile.id [RESTRICT]` |
| `review_report` | `id` | `review_id -> review.id [CASCADE]`; `reported_by -> user.id [SET NULL]` |
| `review_moderation_event` | `id` | `review_id -> review.id [RESTRICT]`; `admin_id -> user.id [RESTRICT]` |

### Recommendations and AI controls

Definitions: [recommendation.schema.ts](./src/recommendations/recommendation.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `ai_consent` | `id` | `client_id -> user.id [CASCADE]` |
| `practitioner_embedding` | `practitioner_id` | `practitioner_id -> practitioner_profile.id [CASCADE]` |
| `recommendation_run` | `id` | `client_id -> user.id [CASCADE]` |
| `recommendation_candidate` | `(run_id, practitioner_id)` | `run_id -> recommendation_run.id [CASCADE]`; `practitioner_id -> practitioner_profile.id [RESTRICT]` |
| `recommendation_report` | `id` | `run_id -> recommendation_run.id [CASCADE]`; `client_id -> user.id [SET NULL]`; `practitioner_id -> practitioner_profile.id [RESTRICT]`; `reviewed_by -> user.id [SET NULL]` |
| `ai_runtime_setting` | `id` | `updated_by -> user.id [SET NULL]` |
| `ai_usage_daily` | `(client_id, usage_date)` | `client_id -> user.id [CASCADE]` |

### Webhooks, idempotency, and reconciliation

Definitions: [operations.schema.ts](./src/operations/operations.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `webhook_event` | `id` | — |
| `idempotency_record` | `id` | — |
| `reconciliation_run` | `id` | — |
| `reconciliation_item` | `id` | `run_id -> reconciliation_run.id [CASCADE]`; `payment_id -> payment.id [SET NULL]`; `payout_id -> payout.id [SET NULL]` |
| `outbox_event` | `id` | — |

### Notifications

Definitions: [notification.schema.ts](./src/notifications/notification.schema.ts).

| Table | Primary key | Foreign-key relationships |
| --- | --- | --- |
| `notification_preference` | `id` | `user_id -> user.id [CASCADE]` |
| `notification` | `id` | `user_id -> user.id [CASCADE]` |
| `notification_delivery` | `id` | `invitation_id -> practitioner_invitation.id [CASCADE]`; `user_id -> user.id [CASCADE]`; composite `(notification_id, user_id) -> notification.(id, user_id) [CASCADE]` |

The composite notification-delivery foreign key ensures that a delivery's
`user_id` is the same user who owns the referenced notification. The schema
also requires exactly one delivery target: a user notification or an email
invitation.

## Cardinality and join tables

The following unique keys make the associated foreign-key relationship
one-to-one or prevent duplicate associations:

- One-to-one: `user`–`client_profile`, `user`–`practitioner_profile`,
  `client_profile`–`client_preference`, `practitioner_profile`–
  `practitioner_payout_account`, `practitioner_profile`–`payout_preference`,
  `booking`–`booking_consent`, `booking`–`session_outcome`, `booking`–
  `video_room`, `booking`–`payment_allocation`, `booking`–`test_attempt`,
  `booking`–`review`, `earning_ledger_entry`–`earning_stage`,
  `practitioner_profile`–`practitioner_embedding`, and `test_attempt`–
  `test_consent` / `certificate`.
- One payment per recurring period is enforced by a partial unique index on
  `payment.schedule_period_id`.
- Composite join tables: `client_preference_service` links client preferences
  to services; `practitioner_specialty` links practitioners to specialties;
  `conversation_booking` links conversations to bookings;
  `practitioner_test_approval` links practitioners to test instruments;
  `payout_allocation` links payouts to ledger entries; and
  `recommendation_candidate` links runs to practitioners.
- `practitioner_service` is unique per `(practitioner_id, service_id)`;
  `test_instrument_version` is unique per `(instrument_id, version)`.

All other unique indexes—including idempotency keys, provider references,
notification delivery targets, and partial active-payout constraints—are
declared in the domain schema files linked above.

## Intentional non-foreign-key references

Some identifiers are polymorphic or belong to an external provider, so they
cannot be enforced as ordinary foreign keys:

- `account_deletion_blocker.resource_type/resource_id` identifies either a
  booking or recurring schedule; the type check limits the resource type.
- `outbox_event.aggregate_type/aggregate_id` points to a domain aggregate.
- `notification.resource_type/resource_id` identifies the notified resource.
- Paystack references, Daily room names, webhook provider IDs, certificate
  object keys, and idempotency actor hashes are external or operational
  references, not relational parent keys.
- Availability overlap checks, booking-slot conflicts, service/version
  eligibility, balance reconciliation, and state-transition rules require
  application transactions or other explicit database logic; foreign keys
  alone do not enforce them.

## Migrations and data safety

Migration files are stored in [drizzle/](./drizzle/), with their order recorded
in [\_journal.json](./drizzle/meta/_journal.json). The schema migration that
converts existing text IDs to UUIDs includes a preflight for invalid UUIDs,
case-insensitive duplicate emails, unsupported existing state values, and
dangling user references.
