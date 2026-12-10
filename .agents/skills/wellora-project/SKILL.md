---
name: wellora-project
description: Wellora backend architecture, database schema patterns, workflows, and conventions. Use when working on backend, database, or shared project conventions.
---

# Wellora Project Skill (Backend)

## Project Overview

Wellora connects adults in Nigeria with verified psychologists and occupational therapists. Clients book and pay per session (or monthly for recurring care), meet on video inside Wellora, chat privately, and can take approved online tests that a psychologist scores. Practitioners and admins also use the platform.

**Backend Stack:**
- NestJS + TypeScript + Drizzle ORM (PostgreSQL)
- Database: PostgreSQL with comprehensive schema (12 domain areas)
- Auth: Firebase UID integration + session tokens
- Payments: Paystack with idempotency, webhooks, reconciliation
- Real-time: Daily.co video rooms, attendance events
- AI/Recommendations: pgvector embeddings, semantic similarity, practitioner ranking

---

## Backend Architecture

### Database Schema Patterns (12 domains in `backend/src/**/*.schema.ts`)

All schemas follow consistent patterns:

1. **UUID primary keys** with `defaultRandom()`
2. **Timestamps** via shared utility (`withTimestamps()`, `withCreatedAt()`)
3. **Explicit check constraints** for enum-like values (not relying on TypeScript types alone)
4. **Unique indexes** for business keys
5. **Foreign keys** with appropriate `onDelete` behavior (`cascade`, `restrict`, `set null`)
6. **Export object** at bottom: `export const domainSchema = { table1, table2, ... }`

### Schema Domains

| Domain | File | Core Tables |
|--------|------|-------------|
| Auth | `auth.schema.ts` | user, session, authToken, accountDeletionRequest, accountDeletionBlocker |
| Catalog | `catalog.schema.ts` | clientProfile, practitionerProfile, specialty, service, testInstrument, availabilityRule, verification*, practitionerPayoutAccount |
| Booking | `booking.schema.ts` | paymentMethod, recurringSchedule, booking, bookingConsent, bookingEvent |
| Payment | `payment.schema.ts` | payment, paymentAllocation, paymentAttempt, paymentEvent, refundRequest, refund, refundEvent |
| Session | `session.schema.ts` | videoRoom, attendanceEvent, sessionOutcome, conversation, message, messageReport |
| Testing | `testing.schema.ts` | practitionerTestApproval, testAttempt, testConsent, testAnswer, certificate |
| Review | `review.schema.ts` | review, reviewReport, reviewModerationEvent |
| Recommendation | `recommendation.schema.ts` | aiConsent, practitionerEmbedding, recommendationRun, recommendationCandidate, aiRuntimeSetting |
| Payout | `payout.schema.ts` | payoutPolicy, payoutPreference, earningLedgerEntry, earningStage, payout, payoutAllocation |
| Operations | `operations.schema.ts` | webhookEvent, idempotencyRecord, reconciliationRun, reconciliationItem, outboxEvent |
| Audit | `audit.schema.ts` | auditLog |
| Notification | `notification.schema.ts` | notificationPreference, notification, notificationDelivery |

### Key Conventions

- **Money in kobo** (integer, `bigint` with `mode: 'number'`): `feeKobo`, `budgetMinKobo`, `amountKobo`
- **Timezone-aware timestamps**: `timestamp('created_at', { withTimezone: true })`
- **Check constraints** for every enum column: `sql`${table.status} IN ('val1', 'val2')``
- **Array columns** for multi-value: `text('codes').array().notNull().default(sql\`'{}"::text[]\`)`
- **Computed/denormalized fields** avoided — prefer joins or runtime computation
- **Soft deletes** via `deletedAt` timestamp, not boolean flags

### Migration Workflow

```bash
cd backend
npm run db:generate   # Generate migration from schema changes
npm run db:migrate    # Apply migrations (only when explicitly asked)
```

Never edit migration files in `backend/drizzle/` by hand.

---

## Key Workflows

### Booking Flow
1. Client selects practitioner → views availability (from `availabilityRule` + `availabilityException`)
2. Client books → creates `booking` with status `pending_payment`
3. Client pays → `payment` created, webhook confirms, `booking` → `confirmed`
4. Session time → `videoRoom` created (Daily.co), `attendanceEvent` tracks join/leave
5. After session → `sessionOutcome` recorded, `earningLedgerEntry` created for practitioner

### Payment Flow (Paystack)
- **Idempotency**: `idempotencyRecord` prevents duplicate processing
- **Webhooks**: `webhookEvent` stores raw payload, processed async
- **Reconciliation**: `reconciliationRun` + `reconciliationItem` for periodic audits
- **Refunds**: `refundRequest` → `refund` → `refundEvent`, full audit trail

### Verification Flow
1. Admin invites practitioner → `practitionerInvitation` with token
2. Practitioner submits documents → `evidenceDocument` (encrypted, SHA-256)
3. Admin reviews against `verificationChecklistItem` → creates `verificationRecord` + `verificationRecordItem`
4. Decision: `approved` → `practitionerProfile.status` = `approved`, `approvedAt` set, `nextReviewOn` set

### Payout Flow
- `earningLedgerEntry` tracks each session earning (status: `held` → `available` → `paid`)
- `payoutPolicy` defines hold periods, minimums, schedules
- Practitioner sets `payoutPreference` (auto/manual, schedule)
- `payout` created → `payoutAllocation` links to ledger entries → Paystack transfer

### AI Recommendations
- `aiConsent` per client (opt-in for embedding generation)
- `practitionerEmbedding` (pgvector) updated on profile changes
- `recommendationRun` batches candidates → `recommendationCandidate` with scores
- `aiRuntimeSetting` controls algorithm params (weights, thresholds)

---

## Testing & Verification

### Verification Approach
- Use `verify-app` skill when choosing/generating/running tests
- Reuse valid sessions from `playwright/auth.json` (client/practitioner/admin credentials)
- Backend logs: NestJS console output from `npm run start:dev` in `backend/`
- Run tests only for major features; fixes don't require full test suite

### Debugging
- Use `debug-app` skill: read relevant code + recent logs → fix root cause → verify
- Fix only clearly related incidental issues

---

## Project Conventions (from AGENTS.md)

1. **Never guess object shapes** — check source of truth (Drizzle schemas in `backend/src/**/*.schema.ts`)
2. **Use npm** (not pnpm) in `backend/` and `frontend/` — keep existing lockfiles
3. **Don't edit migrations by hand** — generate with `npm run db:generate`
4. **Reusable, modular code** — utilities shared, avoid duplication
5. **High cohesion, low coupling** — clean, maintainable code
6. **Concise prompts** — keep AI prompts and responses concise
7. **User-facing copy** — short, plain language, no em dashes, lives in `docs/design/copy/`, use `wellora-language` + `humanizer` skills
8. **Shared constants/enums** — never compare against literal strings (e.g., use exported role constants, not `'admin'`)
9. **Never push to main** unless explicitly asked
10. **Reuse valid sessions** for testing login; read credentials from `playwright/auth.json`

---

## File Locations Reference

### Backend
- Schemas: `backend/src/**/*.schema.ts`
- Schema utilities: `backend/src/database/schema-utils.ts`
- Migrations: `backend/drizzle/`

### Design (for reference)
- System: `docs/design/design.md`
- Status: `docs/design/design-status.md`
- Copy: `docs/design/copy/` (public, client, practitioner, admin, emails, legal)
- References: `docs/design/references/user/`

### Skills
- Project: `.agents/skills/wellora-project/SKILL.md` (this file)
- Language: `.agents/skills/wellora-language/SKILL.md`