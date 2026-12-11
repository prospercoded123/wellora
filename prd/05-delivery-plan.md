# Delivery plan

Tasks build the [requirements](03-requirements.md) using the [architecture](04-architecture.md). Acceptance criteria link to requirements rather than repeating them; a task adds only what the requirement doesn't say (test method, load numbers, tooling).

Team: 2–4 developers. Target: pilot-ready in about 10–12 weeks. Sizes: **S** ≈ 1–2 days, **M** ≈ 3–5 days, **L** ≈ 6–10 days (one developer).

## Suggested order

| Weeks (approx.) | Milestones | Why this order |
| :---- | :---- | :---- |
| 1–2 | [M1 Foundations](#milestone-m1-foundations) | Everything depends on auth, the database, deploys and access control |
| 2–4 | [M2 Practitioner onboarding](#milestone-m2-practitioner-onboarding-and-verification), [M3 Discovery](#milestone-m3-discovery) (parallel) | Practitioners must exist and be verified before anyone can book; recruitment runs alongside |
| 4–7 | [M4 Booking and payments](#milestone-m4-booking-and-payments), [M5 Video and attendance](#milestone-m5-video-sessions-and-attendance) | The core paid journey |
| 7–9 | [M13 Practitioner earnings and payouts](#milestone-m13-practitioner-earnings-and-payouts) | Needs paid bookings (M4) and session outcomes (M5); practitioners must be paid during the pilot |
| 6–8 | [M6 Chat](#milestone-m6-chat), [M11 Ratings and reviews](#milestone-m11-ratings-and-reviews) (parallel) | Both need completed bookings; neither needs the other |
| 8–10 | [M7 Recurring schedules](#milestone-m7-recurring-schedules-and-monthly-billing), [M8 Online testing](#milestone-m8-online-testing-and-certificates) (parallel) | Built last so they can slip without blocking the pilot ([R-1](06-assumptions-risks-questions.md#r-1)) |
| 10–12 | [M9 Launch readiness](#milestone-m9-launch-readiness-and-deployment), [M10 Documentation](#milestone-m10-documentation) | Security, load, legal, restore drill, cutover |
| After pilot launch (proposed) | [M12 AI recommendations](#milestone-m12-ai-practitioner-recommendations) | Adds little with 8–15 practitioners; needs legal sign-off on sending health text to AI services ([Q-16](06-assumptions-risks-questions.md#q-16)) |

**First vertical slice (end of week ~6):** an admin invites and approves one practitioner → the practitioner sets availability and a bank account → a client finds them, books a single session, pays with a Paystack test card → both join the Daily room → the outcome is recorded. This proves M1, a thin M2, M3, M4 and M5 together.

**Pilot gate:** M1–M6, M11 and M13 done = pilot can start with single bookings, chat and ratings. M7 and M8 can join the pilot when ready.

---

## Milestone M1: Foundations

**Goal:** a deployable, secure skeleton every other milestone builds on.
**Definition of done:** staging and production run on Railway; users can sign up, verify, sign in and delete their account; roles and ownership checks are enforced and tested; emails send; errors reach Sentry.
**Depends on:** Railway, Gmail account with App Password, Sentry account.
**Covers:** [FR-1](03-requirements.md#fr-1)–[FR-6](03-requirements.md#fr-6), [FR-51](03-requirements.md#fr-51), [FR-52](03-requirements.md#fr-52) (service), [NFR-1](03-requirements.md#nfr-1), [NFR-5](03-requirements.md#nfr-5)–[NFR-8](03-requirements.md#nfr-8), [NFR-12](03-requirements.md#nfr-12)–[NFR-15](03-requirements.md#nfr-15), [UP-20](04-architecture.md#up-20)–[UP-23](04-architecture.md#up-23), [UP-27](04-architecture.md#up-27), [UP-29](04-architecture.md#up-29), [UP-30](04-architecture.md#up-30), [UP-36](04-architecture.md#up-36)

<a id="m1-t1"></a>
### M1-T1 Repository and tooling (S)
- [x] M1-T1.1 Keep the current npm-managed project and `backend/` API/worker location; pnpm and Turborepo are not required.
- [ ] M1-T1.2 Strict TypeScript, ESLint, Prettier, commit hooks
- [ ] M1-T1.3 Shared Zod schemas and types for API requests and responses
Acceptance: backend build and tests pass from `backend/`; frontend-owned tooling is tracked with the web application.

<a id="m1-t2"></a>
### M1-T2 Continuous integration (S)
- [ ] M1-T2.1 GitHub Actions: lint, typecheck, unit and integration tests (Postgres service), build
- [ ] M1-T2.2 Dependency audit and Dependabot
- [ ] M1-T2.3 Lighthouse CI budget for public pages ([NFR-1](03-requirements.md#nfr-1))
Acceptance: a failing test or budget blocks merge.

<a id="m1-t3"></a>
### M1-T3 Environments and deployment (M)
- [ ] M1-T3.1 Railway project in EU West: web, api, worker, Postgres; staging and production environments
- [ ] M1-T3.2 Secrets in Railway variables; `.env.example` documented
- [ ] M1-T3.3 Health endpoints; custom domains with TLS
- [ ] M1-T3.4 Deploy from `main` to staging automatically, production on manual promotion; rollback tested once
- [ ] M1-T3.5 Use a Postgres image with the pgvector extension from day one, so AI recommendations need no database migration later
Acceptance: a merge reaches staging without manual steps; rollback restores the previous build in under 10 minutes.

<a id="m1-t4"></a>
### M1-T4 Database and migrations (M)
- [ ] M1-T4.1 Drizzle schema for users, profiles, audit log, notifications (other entities added by their milestones)
- [ ] M1-T4.2 Migration workflow (expand then contract), seed script with fake data
- [ ] M1-T4.3 Redis service on Railway (`noeviction`, persistence on) and BullMQ in the worker; Bull Board dashboard behind admin login
- [ ] M1-T4.4 Shared helpers: money as integer kobo, times in UTC with timezone display ([NFR-14](03-requirements.md#nfr-14))
- [ ] M1-T4.5 Outbox table and relay into BullMQ, with job IDs from outbox rows ([UP-48](04-architecture.md#up-48)); cache helper that refuses keys without an expiry ([UP-49](04-architecture.md#up-49))
Acceptance: migrations run in CI and on deploy; seed produces a usable dev environment; with Redis stopped, outbox rows wait and are delivered once it restarts (test).

<a id="m1-t5"></a>
### M1-T5 Authentication (M)
- [x] M1-T5.1 Backend: Firebase ID-token verification through Firebase Admin, verified-email gate, preferred language and "18 or older" confirmation during profile creation ([FR-1](03-requirements.md#fr-1))
- [ ] M1-T5.1 Frontend/Firebase project: email + password sign-up/sign-in, email verification and password reset.
- [x] M1-T5.2 Rate-limit API/profile-sync routes by IP and Firebase UID with Redis ([NFR-6](03-requirements.md#nfr-6)).
- [ ] M1-T5.2 Configure and verify Firebase sign-in abuse protections in the Firebase project.
- [x] M1-T5.3 Roles (client, practitioner, admin) in PostgreSQL.
- [ ] M1-T5.3 Confirm and configure Firebase-supported MFA for admins before launch.
- [ ] M1-T5.4 Frontend/Firebase: resend verification and change-email flow ([UP-22](04-architecture.md#up-22))
- [x] M1-T5.5 Backend tests cover profile verification gates and authenticated session handling; end-to-end coverage for frontend/Firebase flows remains with the web owner.
Acceptance: [FR-1](03-requirements.md#fr-1), [FR-2](03-requirements.md#fr-2), [FR-4](03-requirements.md#fr-4) and [NFR-6](03-requirements.md#nfr-6) criteria pass in integration tests.

<a id="m1-t6"></a>
### M1-T6 Authorization layer (M)
- [x] M1-T6.1 Global role/auth guard with `@Roles` and `@Authenticated`; `@CurrentUser` exposes the verified Firebase profile.
- [x] M1-T6.2 Shared ownership and participant checks; privileged staff access must be handled separately and audited.
- [x] M1-T6.3 Shared cross-account test helper for resource tests ([UP-20](04-architecture.md#up-20)).
Acceptance: each feature that adds user-owned resources must extend the harness and prove user A gets 404/403 on user B's resources.

<a id="m1-t7"></a>
### M1-T7 Audit log (S)
- [x] M1-T7.1 Append-only audit table and helper; database trigger blocks row updates and deletes.
- [x] M1-T7.2 Audit helpers and sensitive-read logging.
- [ ] M1-T7.2 Feature-specific admin actions must call the helper as those admin features are added.
- [ ] M1-T7.3 Admin search screen (frontend-owned)
Acceptance: audit rows can't be updated or deleted through the app.

<a id="m1-t8"></a>
### M1-T8 Notification service (S)
- [x] M1-T8.1 `EmailProvider` interface, Gmail SMTP adapter and fixed-content transactional templates.
- [ ] M1-T8.1 Approve transactional templates.
- [x] M1-T8.2 In-app notifications table and API.
- [ ] M1-T8.2 Notification bell UI (frontend-owned)
- [x] M1-T8.3 BullMQ on Redis, retries, configurable daily attempt cap and 80% warning ([UP-29](04-architecture.md#up-29))
- [x] M1-T8.4 Fixed notification templates prevent health or message content from being passed into email notifications ([FR-52](03-requirements.md#fr-52))
- [ ] M1-T8.5 Proposed `SmsProvider` interface + Termii adapter; phone verification by one-time code and SMS opt-in; email and in-app still send when SMS fails ([FR-89](03-requirements.md#fr-89), [UP-64](04-architecture.md#up-64)). Awaiting approval.
Acceptance: a failed send retries and is visible in job metrics.

<a id="m1-t9"></a>
### M1-T9 Observability (S)
- [x] M1-T9.1 Sentry with data scrubbing for API and worker.
- [ ] M1-T9.1 Web Sentry integration (frontend-owned); verify Sentry delivery after environment configuration.
- [x] M1-T9.2 Pino structured logs with redaction list and a passing redaction test ([NFR-8](03-requirements.md#nfr-8))
- [x] M1-T9.3 Database-backed health endpoint and 10-minute worker job-delay warning ([UP-36](04-architecture.md#up-36))
- [ ] M1-T9.3 External uptime monitoring and alert routing require deployment configuration.
- [x] M1-T9.4 Redis memory warning at 70% and queue-depth metrics ([UP-49](04-architecture.md#up-49))
Acceptance: a test error appears in Sentry without personal data; a redaction test passes.

<a id="m1-t10"></a>
### M1-T10 Web shell and design system (M)
- [ ] M1-T10.1 Frontend-owned: load the `design-system` skill; define tokens, typography, colour, components
- [ ] M1-T10.2 Frontend-owned: Next.js layouts for public, client, practitioner and admin areas
- [ ] M1-T10.3 Frontend-owned: mobile-first, 320 px minimum, accessible components ([NFR-12](03-requirements.md#nfr-12))
- [ ] M1-T10.4 Frontend-owned: persistent crisis link in the header of every page
Acceptance: axe shows no serious violations; initial JS within budget.

<a id="m1-t11"></a>
### M1-T11 Account settings and deletion (M)
- [ ] M1-T11.1 Contact details and notification preferences ([FR-5](03-requirements.md#fr-5))
- [x] M1-T11.2 Authenticated deletion-scope endpoint and confirmed deletion request; block while registered bookings or schedules are active ([UP-23](04-architecture.md#up-23))
- [ ] M1-T11.2 Connect blocker registration/clearing to booking and schedule workflows when those features are added.
- [x] M1-T11.3 Durable deletion job removes current profile/auth/notification data and Firebase identity with retries; later milestones must register their own deletion/anonymisation steps.
Acceptance: after deletion, no personal data for that user remains (checked by a test query across tables).

---

## Milestone M2: Practitioner onboarding and verification

**Goal:** admins can bring verified practitioners onto the platform, and practitioners can get ready to be booked.
**Definition of done:** a practitioner goes from invite to published profile with availability and a verified payout account; expiry and suspension work automatically.
**Depends on:** M1; verification checklist agreed ([Q-2](06-assumptions-risks-questions.md#q-2)); Paystack test account.
**Covers:** [FR-40](03-requirements.md#fr-40)–[FR-49](03-requirements.md#fr-49), [UP-6](04-architecture.md#up-6), [UP-24](04-architecture.md#up-24)–[UP-26](04-architecture.md#up-26), [UP-31](04-architecture.md#up-31), [UP-34](04-architecture.md#up-34)

<a id="m2-t1"></a>
### M2-T1 Invitations (S)
- [ ] M2-T1.1 Admin creates invite (name, email, profession) per [FR-45](03-requirements.md#fr-45)
- [ ] M2-T1.2 Practitioner accepts, sets password; resend and revoke
Acceptance: [FR-45](03-requirements.md#fr-45) criteria pass; no API route creates a practitioner without an invite.

<a id="m2-t2"></a>
### M2-T2 Evidence upload (M)
- [ ] M2-T2.1 Railway private bucket behind a `FileStorage` interface (S3 API); presigned upload URLs; PDF/JPG/PNG only, 10 MB max ([UP-25](04-architecture.md#up-25))
- [ ] M2-T2.2 Evidence types per profession (configurable)
- [ ] M2-T2.3 Admin viewer via short-lived presigned download URLs
Acceptance: disallowed types and sizes are rejected server-side; URLs expire within 10 minutes.

<a id="m2-t3"></a>
### M2-T3 Verification checklist and decisions (M)
- [ ] M2-T3.1 Checklist per profession (occupational therapist: MRTB licence, expiry 31 Dec; psychologist: per [Q-2](06-assumptions-risks-questions.md#q-2))
- [ ] M2-T3.2 Decisions: approve, more evidence, reject, suspend, reactivate, each with reason and confirmation ([UP-26](04-architecture.md#up-26))
- [ ] M2-T3.3 Record reviewer, evidence checked, licence expiry, next review date ([FR-46](03-requirements.md#fr-46))
Acceptance: [FR-46](03-requirements.md#fr-46) and [FR-47](03-requirements.md#fr-47) criteria pass.

<a id="m2-t4"></a>
### M2-T4 Licence expiry monitoring (S)
- [ ] M2-T4.1 Daily job for reminders and hiding on expiry ([FR-48](03-requirements.md#fr-48))
- [ ] M2-T4.2 Existing bookings after expiry handled the same as suspension ([UP-6](04-architecture.md#up-6))
Acceptance: [FR-48](03-requirements.md#fr-48) criteria pass, tested with a fixed clock across the expiry date.

<a id="m2-t5"></a>
### M2-T5 Suspension effects (M)
- [ ] M2-T5.1 Cancel future bookings with full refunds (uses M4 refund service; stub until M4)
- [ ] M2-T5.2 End recurring schedules; notify clients with alternative practitioners
- [ ] M2-T5.3 Chat stays readable but closed to new messages
Acceptance: [FR-49](03-requirements.md#fr-49) criteria pass in an integration test.

<a id="m2-t6"></a>
### M2-T6 Profile and services editor (M)
- [ ] M2-T6.1 Bio, photo, session languages from the fixed list ([FR-78](03-requirements.md#fr-78)), specialties
- [ ] M2-T6.2 Services with fee (within admin fee range, [Q-4](06-assumptions-risks-questions.md#q-4)) and duration
- [ ] M2-T6.3 Credential fields read-only to practitioners
Acceptance: [FR-40](03-requirements.md#fr-40) criteria pass.

<a id="m2-t7"></a>
### M2-T7 Availability (M)
- [ ] M2-T7.1 Weekly rules and one-off blocks, stored in UTC with the practitioner's timezone ([UP-24](04-architecture.md#up-24))
- [ ] M2-T7.2 Slot generation by service duration, with buffer between sessions
- [ ] M2-T7.3 Blocking a booked slot: confirm, cancel and refund ([UP-31](04-architecture.md#up-31))
Acceptance: unit tests for slot generation across timezones and DST-free WAT.

<a id="m2-t8"></a>
### M2-T8 Payout account (S)
- [ ] M2-T8.1 Bank list and account-number resolution via Paystack ([UP-34](04-architecture.md#up-34))
- [ ] M2-T8.2 Create a Paystack transfer recipient for the verified account
- [ ] M2-T8.3 Block publication until a transfer recipient exists
Acceptance: a test-mode transfer recipient is created and stored.

<a id="m2-t9"></a>
### M2-T9 Practitioner dashboard and admin practitioner list (S)
- [ ] M2-T9.1 Practitioner home: profile status, upcoming bookings (empty until M4), tasks
- [ ] M2-T9.2 Admin list with filters by status and expiry
Acceptance: both render with seed data.

---

## Milestone M3: Discovery

**Goal:** clients understand Wellora and find a suitable practitioner.
**Definition of done:** public pages live; a client with or without preferences sees a ranked, filtered directory with reasons; profiles show next slots.
**Depends on:** M1; M2 data (can use seed data in parallel).
**Covers:** [FR-7](03-requirements.md#fr-7)–[FR-11](03-requirements.md#fr-11), [FR-78](03-requirements.md#fr-78), [UP-33](04-architecture.md#up-33)

<a id="m3-t1"></a>
### M3-T1 Public pages (M)
- [ ] M3-T1.1 Home, services (psychology, occupational therapy, online testing), how verification works
- [ ] M3-T1.2 Pricing, refund policy, privacy notice, terms (content from [GW-9](01-overview.md#groundwork))
- [ ] M3-T1.3 Crisis page with verified contacts ([UP-33](04-architecture.md#up-33), [GW-4](01-overview.md#groundwork))
Acceptance: crisis page reachable in one tap from every page; Lighthouse budget met.

<a id="m3-t2"></a>
### M3-T2 Guided preferences (S)
- [ ] M3-T2.1 Short skippable questionnaire; editable later
- [ ] M3-T2.2 Stored privately; never sent to analytics
Acceptance: [FR-8](03-requirements.md#fr-8) criteria pass.

<a id="m3-t3"></a>
### M3-T3 Directory and filters (M)
- [ ] M3-T3.1 Query only approved, non-expired, published practitioners
- [ ] M3-T3.2 Filters: service, specialty, language, availability window, fee range
- [ ] M3-T3.3 Empty states and "no match" suggestions
- [ ] M3-T3.4 Cache directory results and slot lists in Redis for 60 s; clear on booking and availability changes ([UP-50](04-architecture.md#up-50))
Acceptance: [FR-9](03-requirements.md#fr-9) criteria pass.

<a id="m3-t4"></a>
### M3-T4 Profile page (S)
- [ ] M3-T4.1 Verified badge, credentials, services and fees, cancellation terms
- [ ] M3-T4.2 Next available slots per service
Acceptance: [FR-10](03-requirements.md#fr-10) criteria pass.

<a id="m3-t5"></a>
### M3-T5 Ranking and explanation (S)
- [ ] M3-T5.1 Rank within the selected service by language match ([FR-78](03-requirements.md#fr-78)), preference match and soonest slot; "only my language" toggle with English fallback; rating signal added in [M11-T4](#m11-t4)
- [ ] M3-T5.2 "Why this match" line; public ranking explanation page
Acceptance: unit tests for ranking order.

<a id="m3-t6"></a>
### M3-T6 Analytics (S)
- [ ] M3-T6.1 PostHog EU with an allowlist of events and properties (no health data)
- [ ] M3-T6.2 Funnel: visit → profile view → checkout → paid ([success metrics](01-overview.md#success-metrics))
Acceptance: event schema review shows no sensitive properties.

---

## Milestone M4: Booking and payments

**Goal:** clients book and pay for single sessions and tests; money is always correct.
**Definition of done:** end-to-end booking with Paystack test cards, commission and practitioner share recorded, confirmations sent, cancellations and refunds working, daily reconciliation clean.
**Depends on:** M1, M2 (payout recipients, availability); Paystack test keys; refund policy text ([GW-9](01-overview.md#groundwork)).
**Covers:** [FR-12](03-requirements.md#fr-12)–[FR-18](03-requirements.md#fr-18), [FR-90](03-requirements.md#fr-90), [FR-23](03-requirements.md#fr-23), [FR-44](03-requirements.md#fr-44), [FR-50](03-requirements.md#fr-50), [UP-1](04-architecture.md#up-1)–[UP-5](04-architecture.md#up-5), [UP-14](04-architecture.md#up-14)

<a id="m4-t1"></a>
### M4-T1 Slot hold and booking creation (M)
- [ ] M4-T1.1 `POST /bookings` with idempotency key and slot hold ([FR-12](03-requirements.md#fr-12), [UP-4](04-architecture.md#up-4), [UP-5](04-architecture.md#up-5))
- [ ] M4-T1.2 Database constraint preventing two active bookings for one practitioner slot
- [ ] M4-T1.3 Review screen: time in client timezone with label, total price, refund policy, consent ([FR-13](03-requirements.md#fr-13))
- [ ] M4-T1.4 Hold expiry job
- [ ] M4-T1.5 Clash check: warn the client on the review screen when the slot overlaps one of their own confirmed or held sessions, with "Pick another time" and "Book anyway" ([FR-90](03-requirements.md#fr-90)); the same check runs when setting up a recurring schedule
Acceptance: [FR-12](03-requirements.md#fr-12) and [FR-13](03-requirements.md#fr-13) criteria pass; a concurrent test with 20 parallel requests yields exactly one hold.

<a id="m4-t2"></a>
### M4-T2 Paystack checkout (M)
- [ ] M4-T2.1 `PaymentProvider` interface + Paystack adapter
- [ ] M4-T2.2 Initialize transaction; record commission ([Q-3](06-assumptions-risks-questions.md#q-3)) and practitioner share
- [ ] M4-T2.3 Return page that calls verify
Acceptance: a test-mode payment is recorded with the correct commission and practitioner share.

<a id="m4-t3"></a>
### M4-T3 Payment webhooks and verification (M)
- [ ] M4-T3.1 Signature check on raw body; store event first; unique event ID ([UP-2](04-architecture.md#up-2), [UP-3](04-architecture.md#up-3))
- [ ] M4-T3.2 Re-verify transaction via API before confirming
- [ ] M4-T3.3 Pending-payment re-check job: every 5 min for 1 h, then flag admin ([UP-1](04-architecture.md#up-1))
- [ ] M4-T3.4 Forward-only booking status machine
Acceptance: replayed, reordered and forged webhook fixtures are handled correctly in tests.

<a id="m4-t4"></a>
### M4-T4 Confirmation and receipts (S)
- [ ] M4-T4.1 Confirmation email and in-app notice to both parties
- [ ] M4-T4.2 Receipt with amount, service, practitioner, reference ([FR-18](03-requirements.md#fr-18))
- [ ] M4-T4.3 Add-to-calendar file (.ics) without health details
Acceptance: [FR-15](03-requirements.md#fr-15), [FR-18](03-requirements.md#fr-18) and [FR-52](03-requirements.md#fr-52) criteria pass (template tests).

<a id="m4-t5"></a>
### M4-T5 Cancel and reschedule (M)
- [ ] M4-T5.1 Policy engine: 24h+ full refund, under 24h none; practitioner-initiated always full
- [ ] M4-T5.2 Show outcome before confirm; reschedule to another free slot of the same practitioner
Acceptance: unit tests for every policy row in the [source PRD refund policy](../Wellora_Product_Requirements_Document.docx.md).

<a id="m4-t6"></a>
### M4-T6 Refund requests and admin processing (M)
- [ ] M4-T6.1 Client request with reason; status tracking
- [ ] M4-T6.2 Admin queue with suggested policy outcome; approve/decline with reason; second confirmation ([UP-26](04-architecture.md#up-26))
- [ ] M4-T6.3 Paystack refund with idempotency; pending → processed via webhook; retry and flag admin after 3 failures ([UP-57](04-architecture.md#up-57))
- [ ] M4-T6.4 Refunds reverse the practitioner's earning, or record an owed amount after payout ([M13-T2](#m13-t2)) ([UP-14](04-architecture.md#up-14), [Q-10](06-assumptions-risks-questions.md#q-10))
Acceptance: refund appears in Paystack test dashboard and in the client's receipts.

<a id="m4-t7"></a>
### M4-T7 Reconciliation (S)
- [ ] M4-T7.1 Daily job comparing Paystack transactions and refunds to internal records
- [ ] M4-T7.2 Admin report and mismatch alert ([FR-23](03-requirements.md#fr-23))
Acceptance: an injected mismatch is flagged.

<a id="m4-t8"></a>
### M4-T8 Client and practitioner booking views (S)
- [ ] M4-T8.1 Client: upcoming, past, cancel, reschedule, request refund
- [ ] M4-T8.2 Practitioner: upcoming, past, earnings per session ([FR-44](03-requirements.md#fr-44))
- [ ] M4-T8.3 Admin booking actions ([FR-50](03-requirements.md#fr-50))
Acceptance: access-control harness extended to bookings and payments.

<a id="m4-t9"></a>
### M4-T9 Payment test suite (M)
- [ ] M4-T9.1 Integration tests with signed webhook fixtures
- [ ] M4-T9.2 Playwright journey: book → pay (test card) → confirmed
Acceptance: suite runs in CI on every merge.

---

## Milestone M5: Video sessions and attendance

**Goal:** booked sessions happen privately and their outcome is recorded automatically.
**Definition of done:** both parties join the call inside Wellora in the window; attendance webhooks set outcomes; reminders send; outage path works.
**Depends on:** M4; Daily account with card on file (webhooks). M5-T0 can run as early as week 2, since it needs only a Daily account.
**Covers:** [FR-24](03-requirements.md#fr-24)–[FR-28](03-requirements.md#fr-28), [UP-7](04-architecture.md#up-7)–[UP-10](04-architecture.md#up-10), [UP-35](04-architecture.md#up-35)

<a id="m5-t0"></a>
### M5-T0 Video quality spike from Nigeria (S, do first)
- [ ] M5-T0.1 Create Daily rooms pinned to two or three candidate regions (e.g. Frankfurt, Ireland) plus automatic selection
- [ ] M5-T0.2 Run 50-minute test calls between two people in Lagos (and one other city) on MTN, Airtel and Glo mobile data and on home broadband, on low-end Android phones
- [ ] M5-T0.3 Record round-trip time, packet loss, video freezes and audio quality (Daily network stats in the call), and practitioner/client impressions
- [ ] M5-T0.4 Choose the room region; set low-bandwidth defaults; go/no-go note ([R-12](06-assumptions-risks-questions.md#r-12), [A-26](06-assumptions-risks-questions.md#a-26))
Acceptance: median round trip under 300 ms and no call dropped for more than 30 seconds on at least two of three networks; otherwise escalate the provider decision before building M5-T1 onward.

<a id="m5-t1"></a>
### M5-T1 Video provider adapter (M)
- [ ] M5-T1.1 `VideoProvider` interface: create room, create join token, fetch participants
- [ ] M5-T1.2 Daily adapter: private room, recording and transcription off ([FR-28](03-requirements.md#fr-28)), room expiry after the window
- [ ] M5-T1.3 Create room on booking confirmation, with retries
Acceptance: room created in Daily dev account for a confirmed test booking.

<a id="m5-t2"></a>
### M5-T2 Join flow (S)
- [ ] M5-T2.1 `GET /bookings/:id/join` returns room URL and personal token only inside the window
- [ ] M5-T2.2 Session page with a `VideoCall` component that embeds Daily's ready-made call screen (Prebuilt) using `@daily-co/daily-js`
- [ ] M5-T2.3 Token expiry at window end with eject; rejoin from the session page ([UP-10](04-architecture.md#up-10))
- [ ] M5-T2.4 Pre-join check: camera/mic permissions, low-bandwidth tips, camera-off option
Acceptance: [FR-24](03-requirements.md#fr-24) and [FR-25](03-requirements.md#fr-25) criteria pass with the call running inside Wellora.

<a id="m5-t3"></a>
### M5-T3 Attendance and outcomes (M)
- [ ] M5-T3.1 Daily webhook receiver with signature check and dedupe ([UP-2](04-architecture.md#up-2), [UP-3](04-architecture.md#up-3))
- [ ] M5-T3.2 Outcome rules after end + 15 min: completed, client no-show, practitioner no-show, technical failure ([UP-7](04-architecture.md#up-7), [UP-8](04-architecture.md#up-8))
- [ ] M5-T3.3 Fallback participant query, else "needs review" ([UP-35](04-architecture.md#up-35))
- [ ] M5-T3.4 Automatic refund/rebook offer on practitioner no-show or technical failure ([FR-27](03-requirements.md#fr-27))
Acceptance: [FR-26](03-requirements.md#fr-26) and [FR-27](03-requirements.md#fr-27) criteria pass; unit tests cover each outcome rule with fixture event sequences.

<a id="m5-t4"></a>
### M5-T4 Reminders (S)
- [ ] M5-T4.1 Jobs at 24 h and 1 h before; cancelled if booking changes
Acceptance: rescheduling moves the reminders (test).

<a id="m5-t5"></a>
### M5-T5 Provider outage handling (S)
- [ ] M5-T5.1 If no room exists at window open, notify both and offer free rebook or refund; alert admin ([UP-9](04-architecture.md#up-9))
Acceptance: simulated Daily failure produces the right notices.

<a id="m5-t6"></a>
### M5-T6 Custom call screen (L, could, after pilot)
- [ ] M5-T6.1 Replace the embedded ready-made screen with our own using `@daily-co/daily-react`, behind the same `VideoCall` component
- [ ] M5-T6.2 Wellora design, crisis link and session timer in the call; network-quality indicator
Acceptance: same join, token and attendance behaviour as M5-T2; no regressions in the M5 test suite.

---

## Milestone M6: Chat

**Goal:** clients and their practitioners can message each other safely.
**Definition of done:** real-time text chat and voice notes with offline delivery, safety notice, reporting, practitioner close and reopen, and deletion cascade.
**Depends on:** M1, M4 (bookings define who can chat).
**Covers:** [FR-29](03-requirements.md#fr-29)–[FR-33](03-requirements.md#fr-33), [FR-87](03-requirements.md#fr-87), [FR-88](03-requirements.md#fr-88), [UP-65](04-architecture.md#up-65), [UP-66](04-architecture.md#up-66), [NFR-3](03-requirements.md#nfr-3), [UP-15](04-architecture.md#up-15), [UP-16](04-architecture.md#up-16), [UP-23](04-architecture.md#up-23)

<a id="m6-t1"></a>
### M6-T1 Chat data model (S)
- [ ] M6-T1.1 Conversation per client–practitioner pair, created when the first booking is paid; open or closed status
- [ ] M6-T1.2 Messages with unique client message ID; read receipts
Acceptance: [FR-29](03-requirements.md#fr-29) criteria pass.

<a id="m6-t2"></a>
### M6-T2 Socket.IO server (M)
- [ ] M6-T2.1 Verify Firebase ID token during Socket.IO handshake; join only own conversation rooms
- [ ] M6-T2.2 `message:send` → persist → `message:ack` + `message:new`; dedupe by client message ID ([UP-15](04-architecture.md#up-15))
- [ ] M6-T2.3 History endpoint with pagination
Acceptance: 200-socket load test meets [NFR-3](03-requirements.md#nfr-3).

<a id="m6-t3"></a>
### M6-T3 Chat UI (M)
- [ ] M6-T3.1 Conversation list with unread counts; message thread
- [ ] M6-T3.2 Client-side outbox with retry and sent/delivered/read states
- [ ] M6-T3.3 Reconnect and catch up after offline
Acceptance: [FR-30](03-requirements.md#fr-30) and [FR-31](03-requirements.md#fr-31) criteria pass; a Playwright test sending while offline delivers once after reconnect.

<a id="m6-t4"></a>
### M6-T4 Message notifications (S)
- [ ] M6-T4.1 In-app badge; email "You have a new message" (no content), at most one per conversation per hour ([FR-33](03-requirements.md#fr-33))
Acceptance: [FR-33](03-requirements.md#fr-33) criteria pass (template test).

<a id="m6-t5"></a>
### M6-T5 Safety and reporting (S)
- [ ] M6-T5.1 Permanent crisis notice in every conversation ([FR-31](03-requirements.md#fr-31))
- [ ] M6-T5.2 Report message/conversation → admin case showing only reported messages ([FR-32](03-requirements.md#fr-32))
- [ ] M6-T5.3 Practitioner guidance link to the escalation protocol ([UP-16](04-architecture.md#up-16))
Acceptance: [FR-32](03-requirements.md#fr-32) criteria pass; admins can't open unreported conversations (test).

<a id="m6-t6"></a>
### M6-T6 Chat deletion cascade (S)
- [ ] M6-T6.1 Register chat deletion in the account deletion job ([M1-T11](#m1-t11))
Acceptance: after client deletion, their messages and voice note files are gone for both sides.

<a id="m6-t7"></a>
### M6-T7 Voice notes (M)
- [ ] M6-T7.1 Record in the browser (MediaRecorder, Opus), 2-minute limit, preview before sending
- [ ] M6-T7.2 Presigned upload to the private bucket; send only after the file is confirmed ([UP-65](04-architecture.md#up-65))
- [ ] M6-T7.3 Playback through short-lived links; include voice files in reporting and the deletion cascade
Acceptance: [FR-88](03-requirements.md#fr-88) criteria pass; a voice note sent on a throttled connection arrives once.

<a id="m6-t8"></a>
### M6-T8 Practitioner close and reopen (S)
- [ ] M6-T8.1 Close and reopen endpoints for the practitioner only; audited; `conversation:updated` to both sides
- [ ] M6-T8.2 API rejects sends to a closed conversation in the same transaction as the insert ([UP-66](04-architecture.md#up-66))
- [ ] M6-T8.3 Closed state in the chat UI for both sides; history stays readable
Acceptance: [FR-87](03-requirements.md#fr-87) criteria pass; a client can't send to a closed chat by calling the API directly (test).

---

## Milestone M7: Recurring schedules and monthly billing

**Goal:** clients keep a regular slot and pay monthly without rebooking.
**Definition of done:** schedules create reserved bookings; monthly charges run idempotently; failures retry and pause; changes and cancellations work.
**Depends on:** M4.
**Covers:** [FR-19](03-requirements.md#fr-19)–[FR-22](03-requirements.md#fr-22), [FR-70](03-requirements.md#fr-70)–[FR-77](03-requirements.md#fr-77), [UP-11](04-architecture.md#up-11)–[UP-13](04-architecture.md#up-13), [UP-32](04-architecture.md#up-32), [UP-51](04-architecture.md#up-51)–[UP-56](04-architecture.md#up-56)

<a id="m7-t1"></a>
### M7-T1 Schedule model and setup (M)
- [ ] M7-T1.1 Rule (day, time, weekly or fortnightly), price locked at creation
- [ ] M7-T1.2 Calendar UI showing the practitioner's available recurring slots
- [ ] M7-T1.3 First payment via checkout; store reusable authorization (reject if not reusable)
- [ ] M7-T1.4 Reserve slots for the next period
Acceptance: [FR-19](03-requirements.md#fr-19) criteria pass.

<a id="m7-t2"></a>
### M7-T2 Monthly billing job (M)
- [ ] M7-T2.1 One delayed BullMQ job per schedule, set for 3 days before the period's first session; the notice job runs 2 days before that ([FR-70](03-requirements.md#fr-70))
- [ ] M7-T2.4 Job re-checks schedule status and that the period is unpaid inside the idempotency lock, then charges the saved card ([UP-55](04-architecture.md#up-55), [UP-56](04-architecture.md#up-56))
- [ ] M7-T2.2 Idempotency key per schedule + period; unique constraint ([UP-32](04-architecture.md#up-32))
- [ ] M7-T2.3 On success: confirm the period's sessions, send a receipt, queue the next charge job
Acceptance: [FR-20](03-requirements.md#fr-20) criteria pass; running the job twice charges once (test).

<a id="m7-t3"></a>
### M7-T3 Failed charges and card updates (M)
- [ ] M7-T3.1 Past-due state: notify immediately; sessions "awaiting payment" and refused by the join endpoint ([FR-21](03-requirements.md#fr-21), [UP-54](04-architecture.md#up-54))
- [ ] M7-T3.2 Decline table mapping Paystack reasons to retry or don't retry ([FR-73](03-requirements.md#fr-73), [UP-52](04-architecture.md#up-52)); pending handling ([FR-74](03-requirements.md#fr-74), [UP-51](04-architecture.md#up-51))
- [ ] M7-T3.3 Retries at 24 h and 48 h as delayed jobs; final failure cancels the period's sessions, releases slots, pauses the schedule, notifies both ([UP-11](04-architecture.md#up-11))
- [ ] M7-T3.4 Pay-now checkout and card replacement; paying cancels queued retries ([FR-71](03-requirements.md#fr-71), [FR-72](03-requirements.md#fr-72), [UP-55](04-architecture.md#up-55))
- [ ] M7-T3.5 Card-expiry warning 7 days before the charge date ([UP-12](04-architecture.md#up-12))
Acceptance: [FR-21](03-requirements.md#fr-21), [FR-71](03-requirements.md#fr-71)–[FR-74](03-requirements.md#fr-74) criteria pass, tested with a fixed clock and Paystack test cards for success, decline and pending.

<a id="m7-t4"></a>
### M7-T4 Changes, pause and cancel (M)
- [ ] M7-T4.1 Pause, resume, change day, time or frequency, cancel schedule; cancel one session (policy applies) ([FR-22](03-requirements.md#fr-22), [FR-75](03-requirements.md#fr-75))
- [ ] M7-T4.2 Fee changes don't affect existing schedules until the client accepts ([UP-13](04-architecture.md#up-13))
Acceptance: [FR-22](03-requirements.md#fr-22) criteria pass.

<a id="m7-t5"></a>
### M7-T5 Practitioner-side effects (S)
- [ ] M7-T5.1 Practitioner view of recurring clients with per-session payment state; notice when sessions are cancelled for non-payment ([FR-77](03-requirements.md#fr-77))
- [ ] M7-T5.2 Blocking or suspension refunds affected paid sessions (reuses [M2-T5](#m2-t5), [M2-T7](#m2-t7))
Acceptance: integration test for a block within a paid period.

<a id="m7-t6"></a>
### M7-T6 Recurring test suite (M)
- [ ] M7-T6.1 Period maths unit tests (months with 4 vs 5 sessions, fortnightly, schedule starting mid-month)
- [ ] M7-T6.3 Scenario tests: success; pending then success; fixable decline then pay now; fixable decline twice then final failure; card lost; cancel between notice and charge; dispute
- [ ] M7-T6.2 Playwright journey: set up schedule → first charge → simulated next charge
Acceptance: suite runs in CI.


<a id="m7-t7"></a>
### M7-T7 Disputes (S)
- [ ] M7-T7.1 Handle Paystack dispute webhook: freeze schedule, stop charges, alert admin ([FR-76](03-requirements.md#fr-76), [UP-53](04-architecture.md#up-53))
- [ ] M7-T7.2 Admin action to unfreeze or cancel, with reason
Acceptance: [FR-76](03-requirements.md#fr-76) criteria pass.
---

## Milestone M8: Online testing and certificates

**Goal:** psychologists run approved tests online and clients receive certificates.
**Definition of done:** PHQ-9 and GAD-7 can be booked, taken, scored, interpreted and certified; risk alerts work.
**Depends on:** M4; clinical governance approval of instruments and risk thresholds ([GW-5](01-overview.md#groundwork), [Q-7](06-assumptions-risks-questions.md#q-7)).
**Covers:** [FR-34](03-requirements.md#fr-34)–[FR-39](03-requirements.md#fr-39), [UP-18](04-architecture.md#up-18)–[UP-19](04-architecture.md#up-19)

<a id="m8-t1"></a>
### M8-T1 Instrument engine (M)
- [ ] M8-T1.1 JSON instrument definitions: questions, options, scoring, version
- [ ] M8-T1.2 Seed PHQ-9 and GAD-7 (official English wording)
Acceptance: scoring unit tests match published scoring for sample answer sets.

<a id="m8-t2"></a>
### M8-T2 Instrument approval and test booking (S)
- [ ] M8-T2.1 Admin approves instruments per psychologist ([FR-34](03-requirements.md#fr-34))
- [ ] M8-T2.2 Test service listing, consent with version ([FR-35](03-requirements.md#fr-35)); payment reuses M4
Acceptance: [FR-34](03-requirements.md#fr-34) and [FR-35](03-requirements.md#fr-35) criteria pass.

<a id="m8-t3"></a>
### M8-T3 Test taking (M)
- [ ] M8-T3.1 Accessible one-question-per-screen form; autosave per answer; resume ([UP-18](04-architecture.md#up-18))
- [ ] M8-T3.2 Test window; expiry; psychologist can reopen
Acceptance: [FR-36](03-requirements.md#fr-36) criteria pass (Playwright test closing the browser mid-test).

<a id="m8-t4"></a>
### M8-T4 Scoring and visibility (M)
- [ ] M8-T4.1 Score on submit; store; psychologist-only endpoint ([UP-19](04-architecture.md#up-19))
- [ ] M8-T4.2 Psychologist review screen
Acceptance: [FR-37](03-requirements.md#fr-37) criteria pass (access-control test).

<a id="m8-t5"></a>
### M8-T5 Completion and certificate (S)
- [ ] M8-T5.1 Psychologist marks complete
- [ ] M8-T5.2 PDF certificate with react-pdf, contents per [FR-39](03-requirements.md#fr-39); stored in the storage bucket
- [ ] M8-T5.3 Register test data in the deletion job
Acceptance: [FR-39](03-requirements.md#fr-39) criteria pass.

---

## Milestone M13: Practitioner earnings and payouts

**Goal:** practitioners are paid for completed sessions once the refund window closes, and can see exactly what they've earned and can withdraw.
**Definition of done:** every paid session creates an earning that moves through its stages automatically; practitioners withdraw or use weekly auto-payout; failures and refunds are handled; admins control the window and minimum.
**Depends on:** M4 (payments, refunds), M5 (session outcomes); registered Paystack business account.
**Covers:** [FR-14](03-requirements.md#fr-14), [FR-43](03-requirements.md#fr-43), [FR-79](03-requirements.md#fr-79)–[FR-86](03-requirements.md#fr-86), [NFR-19](03-requirements.md#nfr-19), [UP-14](04-architecture.md#up-14), [UP-58](04-architecture.md#up-58)–[UP-63](04-architecture.md#up-63)

<a id="m13-t0"></a>
### M13-T0 Set up Paystack for payouts (S, do first)
- [ ] M13-T0.1 Request the Manual Payout Account (Settings → Accounts) and ask Paystack support to switch to manual payouts ([DR-10](02-tech-stack.md#dr-10-practitioner-payouts))
- [ ] M13-T0.2 Disable transfer OTP (two-step, code to the business owner) and register the transfer approval URL
- [ ] M13-T0.3 Ask Paystack whether the 60-day transfer rule applies in Nigeria ([Q-18](06-assumptions-risks-questions.md#q-18), [UP-61](04-architecture.md#up-61))
Acceptance: the dashboard payout schedule shows "Settled to Balance"; a test-mode transfer passes through the approval URL.

<a id="m13-t1"></a>
### M13-T1 Earnings ledger (M)
- [ ] M13-T1.1 Earning created as Upcoming in the same transaction as a confirmed payment ([FR-79](03-requirements.md#fr-79))
- [ ] M13-T1.2 Stage totals and daily reconciliation against Paystack
Acceptance: [FR-79](03-requirements.md#fr-79) criteria pass.

<a id="m13-t2"></a>
### M13-T2 Stage changes and refunds (M)
- [ ] M13-T2.1 On a completed outcome, move to In refund window and queue a release job for `available_at` (via the outbox)
- [ ] M13-T2.2 Release job: idempotent; skips earnings with open requests or reviews ([FR-86](03-requirements.md#fr-86), [UP-63](04-architecture.md#up-63))
- [ ] M13-T2.3 Refunds reverse unpaid earnings; after payout, create an owed (negative) earning ([FR-84](03-requirements.md#fr-84), [UP-14](04-architecture.md#up-14))
Acceptance: [FR-84](03-requirements.md#fr-84) and [FR-86](03-requirements.md#fr-86) criteria pass with a fixed clock.

<a id="m13-t3"></a>
### M13-T3 Earnings page (M)
- [ ] M13-T3.1 Totals per stage, per-session list with days left, owed amounts, payout history ([FR-81](03-requirements.md#fr-81))
Acceptance: [FR-81](03-requirements.md#fr-81) criteria pass.

<a id="m13-t4"></a>
### M13-T4 Withdraw and auto-payout (M)
- [ ] M13-T4.1 `PayoutProvider` interface with a Paystack Transfers adapter
- [ ] M13-T4.2 Withdraw: minimum check, one payout in progress per practitioner, idempotency key ([FR-82](03-requirements.md#fr-82), [UP-58](04-architecture.md#up-58))
- [ ] M13-T4.3 Weekly auto-payout job per practitioner ([FR-83](03-requirements.md#fr-83))
- [ ] M13-T4.4 Transfer approval endpoint: approve only transfers matching a pending payout; daily payout cap with alert ([NFR-19](03-requirements.md#nfr-19))
Acceptance: [FR-82](03-requirements.md#fr-82) and [FR-83](03-requirements.md#fr-83) criteria pass; concurrent withdraw test creates one payout.

<a id="m13-t5"></a>
### M13-T5 Payout results and failures (S)
- [ ] M13-T5.1 Transfer webhooks (success, failure, reversal); failure returns the amount to Available ([FR-85](03-requirements.md#fr-85), [UP-59](04-architecture.md#up-59))
- [ ] M13-T5.2 Re-check processing payouts after 1 hour ([UP-60](04-architecture.md#up-60))
- [ ] M13-T5.3 Bank detail change: re-verify, email confirmation, 24-hour payout hold
Acceptance: [FR-85](03-requirements.md#fr-85) criteria pass.

<a id="m13-t6"></a>
### M13-T6 Admin payout settings and oversight (S)
- [ ] M13-T6.1 Settings screen for refund window and minimum payout; audit log; applies to new completions only ([FR-80](03-requirements.md#fr-80), [UP-62](04-architecture.md#up-62))
- [ ] M13-T6.2 Admin view of upcoming, available and failed payouts
Acceptance: [FR-80](03-requirements.md#fr-80) criteria pass.

---

## Milestone M11: Ratings and reviews

**Goal:** clients rate and review practitioners after real sessions, and ratings fairly influence ranking.
**Definition of done:** eligible clients can rate and review; profiles show scores; moderation works; ranking uses the weighted rating.
**Depends on:** M5 (completed-session outcomes), M3 (profiles, ranking); review policy text ([GW-9](01-overview.md#groundwork)).
**Covers:** [FR-57](03-requirements.md#fr-57)–[FR-62](03-requirements.md#fr-62), [FR-11](03-requirements.md#fr-11), [UP-37](04-architecture.md#up-37)–[UP-40](04-architecture.md#up-40)

<a id="m11-t1"></a>
### M11-T1 Rating and review submission (M)
- [ ] M11-T1.1 Review table with a unique booking constraint; eligibility check on session outcome ([FR-57](03-requirements.md#fr-57))
- [ ] M11-T1.2 Rating form with optional text and the privacy warning ([FR-58](03-requirements.md#fr-58))
- [ ] M11-T1.3 Edit within the window; register review handling in the account deletion job ([M1-T11](#m1-t11))
Acceptance: [FR-57](03-requirements.md#fr-57) and [FR-58](03-requirements.md#fr-58) criteria pass; access-control harness extended to reviews.

<a id="m11-t2"></a>
### M11-T2 Profile display (S)
- [ ] M11-T2.1 Score, scale and count; "New on Wellora" state ([FR-59](03-requirements.md#fr-59))
- [ ] M11-T2.2 Paginated review list on the profile
Acceptance: [FR-59](03-requirements.md#fr-59) criteria pass.

<a id="m11-t3"></a>
### M11-T3 Reporting and moderation (M)
- [ ] M11-T3.1 Report button for clients and practitioners; admin queue
- [ ] M11-T3.2 Hide text or remove a fraudulent rating with a recorded reason; audit entries ([FR-61](03-requirements.md#fr-61))
- [ ] M11-T3.3 Published review policy page
Acceptance: [FR-61](03-requirements.md#fr-61) criteria pass; no API path edits a rating value (test).

<a id="m11-t4"></a>
### M11-T4 Ranking integration (S)
- [ ] M11-T4.1 Weighted (Bayesian) rating, recomputed on each new or removed rating ([FR-60](03-requirements.md#fr-60))
- [ ] M11-T4.2 Combined ranking score and updated "why this match" text and explanation page ([FR-11](03-requirements.md#fr-11))
Acceptance: [FR-60](03-requirements.md#fr-60) and [FR-11](03-requirements.md#fr-11) criteria pass; ranking unit tests with fixed fixtures.

<a id="m11-t5"></a>
### M11-T5 Rating prompt (S)
- [ ] M11-T5.1 One in-app and email prompt after a completed session ([FR-62](03-requirements.md#fr-62))
Acceptance: [FR-62](03-requirements.md#fr-62) criteria pass.

---

## Milestone M9: Launch readiness and deployment

**Goal:** safe to put real clients on the platform.
**Definition of done:** all launch checks below pass and the pilot cohort is live.
**Depends on:** M1–M6 (M7, M8 if shipping); legal sign-off ([Q-9](06-assumptions-risks-questions.md#q-9)); live Paystack account ([GW-6](01-overview.md#groundwork)).
**Covers:** [NFR-2](03-requirements.md#nfr-2)–[NFR-4](03-requirements.md#nfr-4), [NFR-9](03-requirements.md#nfr-9), [NFR-10](03-requirements.md#nfr-10)–[NFR-13](03-requirements.md#nfr-13), [NFR-16](03-requirements.md#nfr-16), [NFR-17](03-requirements.md#nfr-17), [UP-28](04-architecture.md#up-28), [UP-30](04-architecture.md#up-30)

<a id="m9-t1"></a>
### M9-T1 Security review (M)
- [ ] M9-T1.1 Review auth, webhooks, access control, file handling against the [threat model](04-architecture.md#threat-model)
- [ ] M9-T1.2 OWASP ZAP baseline scan; fix findings
- [ ] M9-T1.3 Secrets rotation procedure tested
Acceptance: no high or critical findings open.

<a id="m9-t2"></a>
### M9-T2 Load and reliability test (S)
- [ ] M9-T2.1 k6: 50 concurrent API users, 500 chat sockets ([NFR-2](03-requirements.md#nfr-2), [NFR-3](03-requirements.md#nfr-3), [NFR-17](03-requirements.md#nfr-17))
Acceptance: targets met on production-sized staging.

<a id="m9-t3"></a>
### M9-T3 Accessibility and device testing (S)
- [ ] M9-T3.1 Screen-reader pass on core journeys; device matrix ([NFR-13](03-requirements.md#nfr-13)); throttled network ([UP-30](04-architecture.md#up-30))
Acceptance: no blocking issues on a low-end Android over 3G.

<a id="m9-t4"></a>
### M9-T4 Backup restore drill (S)
- [ ] M9-T4.1 Restore latest backup to a scratch environment; time it ([NFR-11](03-requirements.md#nfr-11), [UP-28](04-architecture.md#up-28))
Acceptance: restore completes within 4 hours with data intact.

<a id="m9-t5"></a>
### M9-T5 Legal and policy content (S)
- [ ] M9-T5.1 Privacy notice, terms, refund policy, practitioner agreement, consent texts published ([GW-9](01-overview.md#groundwork))
- [ ] M9-T5.2 Deletion and data-access request paths verified ([NFR-10](03-requirements.md#nfr-10))
- [ ] M9-T5.3 Data inventory review: every stored field has a purpose ([NFR-9](03-requirements.md#nfr-9))
Acceptance: legal sign-off recorded.

<a id="m9-t6"></a>
### M9-T6 Production cutover and pilot onboarding (M)
- [ ] M9-T6.1 Switch Paystack and Daily to live keys; final config review
- [ ] M9-T6.2 Onboard pilot practitioners through the real verification flow
- [ ] M9-T6.3 Smoke test with a real low-value payment and refund
- [ ] M9-T6.4 Monitoring dashboards and on-call rota for pilot weeks
Acceptance: first real paid session completes and reconciles.

<a id="m9-t7"></a>
### M9-T7 Move file storage to Google Cloud Storage (S)
- [ ] M9-T7.1 Create a private Google Cloud Storage bucket with encryption at rest; point the `FileStorage` interface at it ([DR-8](02-tech-stack.md#dr-8-file-storage))
- [ ] M9-T7.2 Copy all beta objects, verify counts and checksums, then delete them from the Railway bucket
- [ ] M9-T7.3 Cross-border review covers the new storage location ([Q-9](06-assumptions-risks-questions.md#q-9))
Acceptance: every stored object opens from Google Cloud Storage; the Railway bucket is empty; public launch doesn't proceed until this is done.

---

## Milestone M12: AI practitioner recommendations

**Goal:** clients can describe their problem in their own words and get well-matched practitioners, safely and privately.
**Definition of done:** consented clients get 3–5 recommendations with reasons; crisis text is caught; failures fall back to filters; evaluation set passes; kill switch works.
**Depends on:** M1–M3, M11 (weighted rating); OpenRouter and Gemini paid accounts; concern list approved by the clinical governance lead ([Q-15](06-assumptions-risks-questions.md#q-15)); legal sign-off ([Q-16](06-assumptions-risks-questions.md#q-16)).
**Covers:** [FR-63](03-requirements.md#fr-63)–[FR-69](03-requirements.md#fr-69), [NFR-18](03-requirements.md#nfr-18), [UP-41](04-architecture.md#up-41)–[UP-47](04-architecture.md#up-47)

<a id="m12-t1"></a>
### M12-T1 Practitioner embeddings (M)
- [ ] M12-T1.1 Enable pgvector; `vector(768)` column with an HNSW cosine index
- [ ] M12-T1.2 Worker job embeds each approved profile (specialties, approach, bio) with Gemini; re-embeds on change; stores model version ([UP-45](04-architecture.md#up-45))
Acceptance: every published practitioner has a current embedding; changing a profile updates it within 5 minutes.

<a id="m12-t2"></a>
### M12-T2 AI provider adapters (S)
- [ ] M12-T2.1 `LlmProvider` for OpenRouter: pinned model, `provider: { zdr: true, data_collection: "deny" }` on every call, 10 s timeout ([UP-47](04-architecture.md#up-47), [UP-41](04-architecture.md#up-41))
- [ ] M12-T2.2 `EmbeddingProvider` for Gemini on a billing-enabled (paid) project
- [ ] M12-T2.3 Per-user rate limit, monthly budget cap and alert ([UP-46](04-architecture.md#up-46))
Acceptance: a test asserts the zero-retention settings on every OpenRouter request; budget cap stops calls when reached.

<a id="m12-t3"></a>
### M12-T3 Crisis check (M)
- [ ] M12-T3.1 Keyword screen plus language-model classification, wording approved by the clinical governance lead
- [ ] M12-T3.2 Crisis screen with contacts; event logged without the raw text ([UP-43](04-architecture.md#up-43))
Acceptance: [FR-65](03-requirements.md#fr-65) criteria pass.

<a id="m12-t4"></a>
### M12-T4 Needs extraction (M)
- [ ] M12-T4.1 Fixed concern list and JSON schema; versioned prompt
- [ ] M12-T4.2 Strict validation; reject anything off-schema ([UP-42](04-architecture.md#up-42))
- [ ] M12-T4.3 Editable needs shown to the client before results ([UP-44](04-architecture.md#up-44))
Acceptance: [FR-66](03-requirements.md#fr-66) criteria pass.

<a id="m12-t5"></a>
### M12-T5 Recommendation chat and results (M)
- [ ] M12-T5.1 Consent step ([FR-64](03-requirements.md#fr-64)); chat-style screen with "browse instead"
- [ ] M12-T5.2 Combined ranking with reasons; fallback to filter results ([NFR-18](03-requirements.md#nfr-18), [UP-41](04-architecture.md#up-41))
- [ ] M12-T5.3 Discard raw text after the request; recommendation log ([FR-68](03-requirements.md#fr-68))
Acceptance: [FR-63](03-requirements.md#fr-63), [FR-64](03-requirements.md#fr-64), [FR-67](03-requirements.md#fr-67) and [FR-68](03-requirements.md#fr-68) criteria pass.

<a id="m12-t6"></a>
### M12-T6 Evaluation and controls (M)
- [ ] M12-T6.1 Evaluation set of anonymised descriptions (English, Pidgin, Yoruba, Igbo, Hausa, crisis cases) with expected needs; runs on every prompt or model change
- [ ] M12-T6.2 Admin kill switch, report queue, model and prompt version display ([FR-69](03-requirements.md#fr-69))
Acceptance: [FR-69](03-requirements.md#fr-69) criteria pass; evaluation pass rate agreed with the clinical governance lead before launch.

---

## Milestone M10: Documentation

**Goal:** a new developer, admin or practitioner can work without asking.
**Definition of done:** docs below exist and were tried by someone who didn't write them.
**Depends on:** each milestone (written alongside).
**Covers:** [UP-27](04-architecture.md#up-27)

<a id="m10-t1"></a>
### M10-T1 Developer documentation (S)
- [ ] M10-T1.1 README: setup, scripts, environments; architecture overview linking this PRD
- [ ] M10-T1.2 Decision records kept in the repo
Acceptance: a new developer runs the app locally in under an hour.

<a id="m10-t2"></a>
### M10-T2 Operations runbooks (S)
- [ ] M10-T2.1 Deploy and rollback ([UP-27](04-architecture.md#up-27)); payment mismatch; Daily outage; suspension; deletion request; security incident
Acceptance: each runbook rehearsed once on staging.

<a id="m10-t3"></a>
### M10-T3 Admin and practitioner guides (S)
- [ ] M10-T3.1 Admin: verification, refunds, reports, reconciliation
- [ ] M10-T3.2 Practitioner: profile, availability, sessions, chat, tests, earnings, escalation protocol
Acceptance: a pilot practitioner completes setup using only the guide.
