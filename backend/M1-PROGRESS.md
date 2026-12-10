# M1 Progress Tracker: Backend Scope

Updated: 10 December 2026

This tracker separates backend implementation from frontend ownership and environment setup. Frontend-owned items are not backend blockers. The delivery plan remains the source of truth for task status.

## M1 status

**M1 is not complete yet.** The rate-limiting and account-deletion backend work is now implemented, but the delivery plan still has backend/infrastructure items open, including CI/deployment/database workflows, Firebase abuse protections and admin MFA configuration, feature-specific audit integration, notification-template approval, contact/preferences settings, and deployment-level observability verification. Frontend-owned tasks are tracked separately and are not being counted as unfinished backend work.

## M1-T1 and M1-T5: Tooling and authentication

- [x] Keep the current npm-managed project and NestJS API/worker in `backend/`; pnpm and Turborepo are not part of the current setup.
- [x] Firebase Admin verifies ID tokens. The API blocks unverified accounts, creates/synchronises profiles, enforces roles, and has authentication tests.
- [ ] Firebase client sign-up/sign-in, verification/reset UI, Firebase abuse settings/MFA, and end-to-end client flows are separate frontend or Firebase-project configuration work.
- [x] API requests are limited by IP and authenticated Firebase UID through Redis, including profile synchronization. Redis failures fail closed with `503`.

## M1-T9: Observability

- [x] Pino JSON logging for the API and worker with redaction paths for credentials, identity fields, request bodies, chat content, test answers, scores, and preference text.
- [x] Redaction test confirms sensitive fields are removed while the user ID remains available.
- [x] API health route checks database connectivity.
- [x] Worker emits queue-depth and Redis-memory samples; it logs a warning when a waiting email job exceeds 10 minutes and when Redis reaches 70% of its configured memory limit.
- [x] Sentry error scrubbing removes request data, headers, breadcrumbs, extras, message text, stack-frame source context, and server names. It preserves the authenticated user ID when available and safe stack metadata.
- [ ] Enable Sentry in the web app (frontend-owned).
- [ ] Configure and verify an external uptime monitor and platform alert rules for worker warning logs.
- [ ] Confirm Sentry events and alert delivery in the configured deployment environment.

## M1-T7 and M1-T8: Audit and notifications

- [x] Append-only audit table, mutation-blocking database trigger, admin search API, audit helpers, and sensitive-read audit logging.
- [ ] Instrument feature-specific admin actions as those backend features are added; the admin search screen is frontend-owned.
- [x] In-app notification table/API, Gmail SMTP adapter, fixed-content email templates, Redis/BullMQ retries, daily cap, and usage warning.
- [ ] Get approval for transactional email wording; the in-app notification bell is frontend-owned.

## M1-T10: Web shell and design system

- [ ] Frontend-owned: this backend task does not include the web shell or design system. No Next.js source is present in this repository.

## M1-T11: Account settings and deletion

- [ ] T11.1 Contact-detail settings and notification preferences are not implemented.
- [x] T11.2 Authenticated client deletion-info and explicit confirmation endpoints; requests are blocked by registered booking/schedule blockers.
- [ ] Booking and schedule workflows must register/clear blockers when those features are added.
- [x] T11.3 Durable PostgreSQL deletion request processing removes current profile/auth/notification data and Firebase identity with retry handling.
- [ ] Later feature milestones must register their booking/schedule blockers and chat/test/financial deletion or anonymisation handlers before introducing those data types. Current schema has no financial, chat, or test data to process.

## Verification

- Backend build and test suites are the required local checks.
- Sentry DSN and production alert destinations are environment/deployment configuration; they are not stored in this repository.
- Apply generated database migrations separately with the configured direct database URL before exercising the API health check against a database.
