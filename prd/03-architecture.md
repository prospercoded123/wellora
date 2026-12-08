# Architecture

Built on the approved stack in [02-tech-stack.md](02-tech-stack.md). Requirements describe behaviour; the tasks that build each one are in [04-requirements.md](04-requirements.md).

Sections most likely to change: payment flows (pending Paystack confirmations, [Q-10](05-assumptions-risks-questions.md#q-10)) and online testing (pending instrument approval, [Q-7](05-assumptions-risks-questions.md#q-7)).

## Functional requirements

Priority uses MoSCoW: **M** must, **S** should, **C** could, **W** won't (this release).

### Accounts and access

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-1"></a>FR-1 | Clients can sign up with email and password and must verify their email before booking | M | Unverified users can browse but are blocked at checkout; verification link expires after 24 hours and can be resent |
| <a id="fr-2"></a>FR-2 | Users can sign in, sign out, and reset a forgotten password | M | Reset link expires in 1 hour and works once; all sessions end after a password change |
| <a id="fr-3"></a>FR-3 | Every user has exactly one role: client, practitioner or admin; each sees only their own area | M | A client calling a practitioner or admin endpoint gets 403; tested per endpoint |
| <a id="fr-4"></a>FR-4 | Admins must use two-factor authentication | M | Admin sign-in without a second factor is refused |
| <a id="fr-5"></a>FR-5 | Clients can update contact details and notification preferences | M | Changes take effect on the next notification |
| <a id="fr-6"></a>FR-6 | Clients can delete their account. Deletion removes profile, preferences, chat history and test responses; financial records are kept in anonymised form | M | Client is shown what will be deleted and must confirm; upcoming bookings must be cancelled first; after deletion the email can sign up again as a new account |

### Discovery

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-7"></a>FR-7 | Public pages explain services, how verification works, pricing, refund policy, privacy, and that Eunoia isn't an emergency service | M | Crisis information is reachable in one tap from every page |
| <a id="fr-8"></a>FR-8 | Clients can set preferences (need, service, language, session times, budget); every question is skippable and editable | M | Directory works with zero preferences set |
| <a id="fr-9"></a>FR-9 | Directory lists only verified, active practitioners, filterable by service, specialty, language, availability and fee range | M | Filters combine; a suspended or expired practitioner never appears |
| <a id="fr-10"></a>FR-10 | Profile shows verified badge (set only by admins), credentials, languages, specialties, services with fee and duration, next available slots, and cancellation terms | M | Practitioners can't edit the badge or credential fields |
| <a id="fr-11"></a>FR-11 | Results are ranked by service match, then preferences, then soonest availability, with a plain-language "why this match" line per practitioner | M | Ranking explanation page exists; no paid placement |

### Booking and payment

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-12"></a>FR-12 | A client can book a single session or test in an open slot; the slot is held for 10 minutes during checkout | M | Two clients can never both confirm the same slot; an abandoned hold frees the slot after 10 minutes |
| <a id="fr-13"></a>FR-13 | Before paying, the client sees time (in their timezone, labelled), total price, refund policy and consent | M | Booking can't proceed without consent ticked |
| <a id="fr-14"></a>FR-14 | Payment goes through Paystack; Eunoia's commission is split automatically and the rest settles to the practitioner | M | Every successful payment has a matching internal record with commission and practitioner share |
| <a id="fr-15"></a>FR-15 | A booking is confirmed only after payment is verified server-side; client and practitioner both get a confirmation | M | No booking ever shows "confirmed" without a verified payment |
| <a id="fr-16"></a>FR-16 | Clients can cancel or reschedule; refunds follow the published policy (24h+ full refund, under 24h none) | M | Policy outcome is shown before the client confirms the cancellation |
| <a id="fr-17"></a>FR-17 | Clients can request a refund with a reason; admins approve or decline with a recorded reason; approved refunds go back to the original payment method | M | Client sees request status; every decision is in the audit log |
| <a id="fr-18"></a>FR-18 | Clients receive a receipt for every charge and refund | M | Receipt shows amount, date, service, practitioner, reference |
| <a id="fr-19"></a>FR-19 | Clients can set a recurring schedule (day, time, weekly or every two weeks) with one practitioner from their available slots | S | Recurring slots are reserved and can't be booked by others |
| <a id="fr-20"></a>FR-20 | Recurring schedules are charged in advance on the same date each month for the sessions until the next charge date, using the saved card | S | Charge amount equals sessions in the period × price; client agreed to amount and date before the first charge |
| <a id="fr-21"></a>FR-21 | A failed recurring charge is retried for 3 days with a notice each time; if still unpaid, that period's sessions are released and the schedule pauses | S | Client can update their card and resume |
| <a id="fr-22"></a>FR-22 | Clients can pause, change or cancel a recurring schedule, or cancel one session in it (same refund policy) | S | Changes apply from the next period; cancelled single sessions follow FR-16 |
| <a id="fr-23"></a>FR-23 | Admins can see a daily reconciliation of payments, refunds and commissions against Paystack | M | Mismatches are flagged within 24 hours |

### Video sessions

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-24"></a>FR-24 | Each confirmed booking gets its own private Daily room; client and practitioner join the call inside Eunoia with personal tokens valid from 10 minutes before until 15 minutes after the scheduled end | M | A token used by anyone else, or outside the window, doesn't admit them |
| <a id="fr-25"></a>FR-25 | If a connection drops, either person can rejoin from the session page within the window | M | Rejoin works without contacting support |
| <a id="fr-26"></a>FR-26 | The system records who joined and when, and sets the session outcome automatically: completed, client no-show, practitioner no-show, or technical failure | M | Outcome set within 30 minutes of session end; unclear cases go to admin review |
| <a id="fr-27"></a>FR-27 | Practitioner no-shows and technical failures trigger the policy outcome (full refund or free rebook) without the client having to ask | S | Client notified with the options |
| <a id="fr-28"></a>FR-28 | Sessions are never recorded or transcribed | M | Recording and transcription are disabled at room level |

### Chat

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-29"></a>FR-29 | A client and a practitioner they have booked can exchange text messages | M | No conversation exists without a booking (past or upcoming) between them |
| <a id="fr-30"></a>FR-30 | Messages appear for the other person within 2 seconds when both are online, and are delivered when an offline person returns | M | No message is lost or duplicated across reconnects |
| <a id="fr-31"></a>FR-31 | Chat permanently shows a "not for emergencies" notice with crisis contacts | M | Visible on every conversation screen |
| <a id="fr-32"></a>FR-32 | Either person can report a message or conversation to admins | S | Report creates an admin case; admins see only the reported messages |
| <a id="fr-33"></a>FR-33 | New-message notifications never include message content | M | Email and in-app alerts say only "You have a new message" |

### Online testing

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-34"></a>FR-34 | Admins approve which test instruments each psychologist may offer | S | A psychologist can't list an unapproved test |
| <a id="fr-35"></a>FR-35 | A client can book a test, read its purpose, fee and preparation, and give test-specific consent | S | Consent is stored with version and timestamp |
| <a id="fr-36"></a>FR-36 | The client takes the test on Eunoia within an open window; answers save as they go and the test can be resumed | S | Closing the browser loses no answers |
| <a id="fr-37"></a>FR-37 | Scores are calculated automatically but visible only to the psychologist; the client never sees a raw score | S | Client API never returns scores |
| <a id="fr-38"></a>FR-38 | Answers that indicate risk of harm (e.g. PHQ-9 item 9 above zero) immediately alert the psychologist and show the client crisis contacts | M (if testing ships) | Alert sent within 1 minute; logged |
| <a id="fr-39"></a>FR-39 | The psychologist marks the test complete after explaining results (in a session or chat); the client then gets a downloadable certificate: name, "psychological assessment", date, psychologist, certificate ID; no test name or results | S | Certificate ID is unique |

### Practitioner portal

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-40"></a>FR-40 | Practitioners edit bio, languages, specialties, and services with fee and duration (within admin-set fee ranges) | M | Credential fields are read-only to them |
| <a id="fr-41"></a>FR-41 | Practitioners set weekly availability and one-off blocks | M | Blocking a booked slot asks for confirmation and triggers a full refund to the client |
| <a id="fr-42"></a>FR-42 | Practitioners see upcoming and past bookings and recurring clients | M | |
| <a id="fr-43"></a>FR-43 | Practitioners add bank details once; the account name is verified and a Paystack subaccount created | M | Unverifiable accounts are rejected; practitioner can't be published without a payout account |
| <a id="fr-44"></a>FR-44 | Practitioners see earnings per session (price, commission, net) | S | Matches the reconciliation |

### Admin

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-45"></a>FR-45 | Only admins can invite practitioners; there is no public practitioner sign-up | M | Invite link is single-use and expires in 7 days |
| <a id="fr-46"></a>FR-46 | Admins collect and review evidence against a checklist per profession, and record the outcome, reviewer, evidence checked, licence expiry and next review date | M | A practitioner can't be published without a recorded approval |
| <a id="fr-47"></a>FR-47 | Admins can approve, request more evidence, reject, suspend and reactivate, each with a reason | M | Every transition is logged |
| <a id="fr-48"></a>FR-48 | Licence expiry is tracked; practitioners get reminders 30 and 7 days before; on expiry they're hidden and can't take new bookings | M | Daily job; tested with a fixed clock |
| <a id="fr-49"></a>FR-49 | Suspending a practitioner cancels their future bookings with full refunds, ends recurring schedules and notifies clients | M | Clients are offered other practitioners |
| <a id="fr-50"></a>FR-50 | Admins can view and act on bookings (cancel, rebook, mark outcome) | M | Each action logged |
| <a id="fr-51"></a>FR-51 | All sensitive reads and every admin action are written to an audit log that admins can search but not edit | M | Audit entries are append-only |

### Notifications

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-52"></a>FR-52 | Email and in-app notifications for: verification, booking confirmation, reminders (24 hours and 1 hour before), cancellations, receipts, refunds, failed charges, new messages, licence expiry | M | No notification contains health details or message content |

### Won't (this release)

| ID | Requirement | Note |
| :---- | :---- | :---- |
| <a id="fr-53"></a>FR-53 | Practitioner subscriptions and sponsored placement | v2 |
| <a id="fr-54"></a>FR-54 | Client ratings and reviews | Later |
| <a id="fr-55"></a>FR-55 | Private client check-ins | Later |
| <a id="fr-56"></a>FR-56 | SMS/WhatsApp notifications, chat attachments, AI matching | Later |

## Non-functional requirements

| ID | Category | Requirement | How verified |
| :---- | :---- | :---- | :---- |
| <a id="nfr-1"></a>NFR-1 | Performance | Public pages: Largest Contentful Paint ≤ 2.5 s on a mid-range Android phone over simulated "Fast 3G"; initial JavaScript ≤ 200 KB gzipped | Lighthouse CI on every merge |
| <a id="nfr-2"></a>NFR-2 | Performance | API p95 latency ≤ 500 ms for reads, ≤ 1 s for writes (excluding Paystack/Daily calls) at 50 concurrent users | Load test (k6) |
| <a id="nfr-3"></a>NFR-3 | Real-time | Chat delivery p95 ≤ 2 s between two online users | Load test with 200 concurrent sockets |
| <a id="nfr-4"></a>NFR-4 | Availability | 99.5% monthly uptime for web and API (≈ 3.6 hours downtime/month) | Uptime monitor |
| <a id="nfr-5"></a>NFR-5 | Security | TLS everywhere; data encrypted at rest (Railway Postgres, R2); passwords hashed by Better Auth (scrypt); secrets only in environment variables | Security review checklist |
| <a id="nfr-6"></a>NFR-6 | Security | Sign-in rate limit: 5 failed attempts per 15 minutes per account and per IP; API rate limits per user | Automated tests |
| <a id="nfr-7"></a>NFR-7 | Access control | Every request checks role and resource ownership; IDs are UUIDs | Automated cross-account access tests for every resource |
| <a id="nfr-8"></a>NFR-8 | Privacy | Chat content, test answers, scores and preference text never go to logs, analytics, Sentry, email or push notifications | Log/analytics redaction tests; review of event schemas |
| <a id="nfr-9"></a>NFR-9 | Privacy | Data minimisation: no date of birth, address or diagnosis collected beyond what a feature needs | Data inventory review |
| <a id="nfr-10"></a>NFR-10 | Retention | Chat and test data deleted on account deletion within 7 days; anonymised financial records kept 6 years (to confirm with legal, [Q-11](05-assumptions-risks-questions.md#q-11)); audit logs kept 2 years | Deletion job test |
| <a id="nfr-11"></a>NFR-11 | Backups | Daily database backups kept 14 days; recovery point ≤ 24 h, recovery time ≤ 4 h; a restore is tested before launch | Restore drill |
| <a id="nfr-12"></a>NFR-12 | Accessibility | WCAG 2.1 AA for client and practitioner flows; usable at 320 px width | axe automated checks + manual screen-reader pass |
| <a id="nfr-13"></a>NFR-13 | Compatibility | Works on the last 2 years of Chrome, Safari, Samsung Internet and Firefox; Android 9+ and iOS 15+ | Device test matrix |
| <a id="nfr-14"></a>NFR-14 | Localisation | Times stored in UTC, shown in the user's timezone with label (default WAT); money stored as integer kobo, shown as ₦ | Unit tests |
| <a id="nfr-15"></a>NFR-15 | Observability | Errors to Sentry with user ID only (no names or content); structured logs; alerts for webhook failures, job failures and payment mismatches | Alert test |
| <a id="nfr-16"></a>NFR-16 | Compliance | NDPA 2023/GAID 2025 obligations from the legal review are met before real client data is collected ([GW-1](01-overview.md#groundwork)) | Legal sign-off |
| <a id="nfr-17"></a>NFR-17 | Scalability | Handles 10x pilot load (1,500 sessions/month, ~500 concurrent chat connections) with no redesign; scaling beyond one API instance needs only a Socket.IO adapter | Load test at 10x |

## High-level architecture

```mermaid
flowchart LR
  subgraph Users
    C["Client browser"]
    P["Practitioner browser"]
    A["Admin browser"]
  end

  subgraph Railway["Railway (EU West, Amsterdam)"]
    WEB["Web app (Next.js)"]
    API["API (Fastify + Socket.IO)"]
    WRK["Worker (pg-boss jobs)"]
    DB[("PostgreSQL")]
  end

  subgraph External["External services"]
    PS["Paystack"]
    DY["Daily"]
    RS["Resend"]
    R2["Cloudflare R2"]
    SE["Sentry / PostHog"]
  end

  C --> WEB
  P --> WEB
  A --> WEB
  WEB -->|"REST (HTTPS)"| API
  C -.->|"WebSocket chat"| API
  P -.->|"WebSocket chat"| API
  API --> DB
  WRK --> DB
  API -->|"checkout, refunds, subaccounts"| PS
  PS -->|"webhooks"| API
  API -->|"create rooms, tokens"| DY
  DY -->|"attendance webhooks"| API
  C -->|"video call (Daily SDK in web app)"| DY
  P -->|"video call (Daily SDK in web app)"| DY
  WRK -->|"monthly charges"| PS
  WRK -->|"emails"| RS
  API -->|"signed URLs"| R2
  C -->|"upload/download via signed URL"| R2
  P -->|"upload/download via signed URL"| R2
  WEB --> SE
  API --> SE
```

| Component | Responsibility | Boundary rules |
| :---- | :---- | :---- |
| Web (Next.js) | All screens for clients, practitioners and admins; public pages rendered on the server | Talks only to the API; holds no secrets except public keys |
| API (Fastify) | Business rules, auth (Better Auth), REST endpoints, Socket.IO chat, webhook receivers | The only service that writes to the database on user request |
| Worker | Scheduled and retried jobs: reminders, monthly charges, payment reconciliation, licence expiry, attendance fallback, deletion | Same codebase as the API, separate process; every job is idempotent |
| PostgreSQL | System of record, including job queue (pg-boss) | Accessed only by API and worker |
| Paystack | Card payments, split settlement, saved-card charges, refunds, subaccounts | Behind `PaymentProvider` interface |
| Daily | Video rooms, join tokens, attendance webhooks; call screen via Daily SDK inside the web app | Behind `VideoProvider` interface (server) and a `VideoCall` component (web) |
| Resend | Transactional email | Behind `EmailProvider` interface |
| R2 | Practitioner evidence documents and certificates | Private bucket; access only through short-lived signed URLs |

## Critical path views

The diagram above is the full map. The views below split it into the seven critical paths, each showing only the components that path touches. Steps are numbered in time order. Solid arrows are requests; dashed arrows are responses or events that arrive later (webhooks, socket pushes). Only the failure branch that matters most for each path is drawn; the rest are in [User flows](#user-flows) and [Unhappy paths](#unhappy-paths).

| Path | Requirements | Components |
| :---- | :---- | :---- |
| [CP-1 Practitioner onboarding](#cp-1-practitioner-onboarding-and-verification) | FR-43, FR-45–FR-48 | Web, API, Postgres, R2, Paystack, Worker, Resend |
| [CP-2 Discover, book and pay](#cp-2-discover-book-and-pay) | FR-9–FR-15 | Web, API, Postgres, Paystack, Worker, Resend |
| [CP-3 Video session and attendance](#cp-3-video-session-and-attendance) | FR-24–FR-28 | Web (Daily SDK), API, Daily, Postgres, Worker |
| [CP-4 Chat](#cp-4-chat) | FR-29–FR-33 | Web, API (Socket.IO), Postgres, Worker, Resend |
| [CP-5 Cancel and refund](#cp-5-cancel-and-refund) | FR-16, FR-17 | Web, API, Postgres, Paystack, Worker |
| [CP-6 Monthly recurring charge](#cp-6-monthly-recurring-charge) | FR-19–FR-21 | Worker, Postgres, Paystack, Resend |
| [CP-7 Online test to certificate](#cp-7-online-test-to-certificate) | FR-35–FR-39 | Web, API, Postgres, Worker, R2 |

### CP-1 Practitioner onboarding and verification

```mermaid
sequenceDiagram
  autonumber
  actor Admin
  actor Prac as Practitioner
  participant Web
  participant API
  participant DB as Postgres
  participant R2
  participant PS as Paystack
  participant Wk as Worker

  Admin->>Web: Create invite
  Web->>API: POST /admin/invitations
  API->>DB: Save single-use invite, 7-day expiry
  API->>Wk: Queue invite email
  Prac->>Web: Open invite, set password
  Web->>API: Accept invite
  API-->>Web: Signed upload URLs
  Prac->>R2: Upload evidence (PDF, JPG, PNG)
  Admin->>Web: Review evidence against checklist
  Web->>API: POST decision (approve)
  API->>DB: Save verification record and audit entry
  Prac->>Web: Add bank details
  Web->>API: PUT payout account
  API->>PS: Resolve account number
  alt Account name does not resolve
    API-->>Web: Reject, ask to fix details
  else Account valid
    API->>PS: Create subaccount with commission
    API->>DB: Store subaccount code, publish profile
  end
  Note over Wk,DB: Daily job hides the practitioner when the licence expires
```

### CP-2 Discover, book and pay

```mermaid
sequenceDiagram
  autonumber
  actor Client
  participant Web
  participant API
  participant DB as Postgres
  participant PS as Paystack
  participant Wk as Worker

  Client->>Web: Choose practitioner and slot
  Web->>API: POST /bookings with idempotency key
  API->>DB: Hold slot for 10 minutes
  API->>PS: Initialize transaction with practitioner subaccount
  API-->>Web: Checkout URL
  Client->>PS: Pay on Paystack checkout
  PS-->>API: charge.success webhook
  API->>DB: Check signature, store event
  API->>PS: Verify transaction
  API->>DB: Confirm booking, record commission and share
  API->>Wk: Queue confirmation and video room creation
  alt Webhook never arrives
    Wk->>PS: Re-verify pending payment every 5 min for 1 hour
    Wk->>DB: Confirm booking, or flag admin
  end
  Wk-->>Client: Confirmation email and in-app notice
```

### CP-3 Video session and attendance

```mermaid
sequenceDiagram
  autonumber
  actor Client
  actor Prac as Practitioner
  participant Web as Web app with Daily SDK
  participant API
  participant DY as Daily
  participant DB as Postgres
  participant Wk as Worker

  Wk->>DY: Create private room, recording off (at booking confirmation)
  Client->>Web: Open session page (window opens 10 min before)
  Web->>API: GET /bookings/id/join
  API->>DB: Check booking, role and time window
  API->>DY: Create meeting token, expires at window end
  API-->>Web: Room URL and token
  Web->>DY: Join call inside Eunoia
  Prac->>DY: Joins the same way
  DY-->>API: participant joined and left webhooks
  API->>DB: Store attendance events, dedupe
  Wk->>DB: After end plus 15 min, work out the outcome
  alt No attendance events received
    Wk->>DY: Fetch participants for the room
  end
  alt Practitioner no-show or technical failure
    Wk-->>Client: Offer full refund or free rebook
  end
```

### CP-4 Chat

```mermaid
sequenceDiagram
  autonumber
  actor Client
  participant Web
  participant API as API with Socket.IO
  participant DB as Postgres
  participant PW as Practitioner web app
  participant Wk as Worker

  Client->>Web: Type and send message
  Web->>API: message send with clientMessageId
  API->>DB: Check they share a booking, save message, dedupe
  API-->>Web: message ack
  alt Practitioner online
    API-->>PW: message new
  else Practitioner offline
    API->>Wk: Queue new-message notice
    Wk-->>PW: Email with no message content, max one per hour
    PW->>API: Reconnect and fetch missed messages
  end
  Note over Web,API: If the connection drops, the web outbox retries until it gets an ack
```

### CP-5 Cancel and refund

```mermaid
sequenceDiagram
  autonumber
  actor Client
  actor Admin
  participant Web
  participant API
  participant DB as Postgres
  participant PS as Paystack
  participant Wk as Worker

  Client->>Web: Cancel booking
  Web->>API: Preview policy outcome
  API-->>Web: Full refund (24h or more) or no refund
  Client->>Web: Confirm
  Web->>API: Cancel and request refund
  API->>DB: Cancel booking, free slot, save refund request
  Admin->>Web: Approve with second confirmation
  Web->>API: POST refund decision
  API->>PS: Refund with idempotency key
  PS-->>API: refund processed webhook
  API->>DB: Mark refunded, record practitioner amount owed if already settled
  API->>Wk: Queue refund receipt
  Wk-->>Client: Receipt
```

### CP-6 Monthly recurring charge

```mermaid
sequenceDiagram
  autonumber
  participant Wk as Worker
  participant DB as Postgres
  participant PS as Paystack
  actor Client

  Note over Wk: Daily job finds schedules due for charging today
  Wk->>DB: Claim schedule and period with idempotency key
  Wk->>PS: Charge saved card authorization with split
  alt Charge succeeds
    PS-->>Wk: Success
    Wk->>DB: Confirm the period's bookings
    Wk-->>Client: Receipt
  else Charge fails
    PS-->>Wk: Failure
    Wk-->>Client: Payment failed, update your card
    loop Daily for 3 days
      Wk->>PS: Retry charge
    end
    alt Still unpaid
      Wk->>DB: Release the period's slots, pause schedule
      Wk-->>Client: Schedule paused
    end
  end
```

### CP-7 Online test to certificate

```mermaid
sequenceDiagram
  autonumber
  actor Client
  actor Psy as Psychologist
  participant Web
  participant API
  participant DB as Postgres
  participant Wk as Worker
  participant R2

  Note over Client,API: Test booked and paid as in CP-2
  Client->>Web: Open test, give consent
  Web->>API: Save consent with version
  loop Each question
    Web->>API: Save answer
    API->>DB: Autosave
  end
  alt Risk item above threshold
    API-->>Web: Show crisis contacts now
    API->>Wk: Alert psychologist within 1 minute
  end
  Client->>Web: Submit
  Web->>API: Submit attempt
  API->>DB: Store score, visible to psychologist only
  Psy->>API: Review score
  Note over Client,Psy: Psychologist explains results in a session or chat
  Psy->>API: Mark test complete
  API->>Wk: Generate certificate
  Wk->>R2: Store certificate PDF
  Client->>API: Download certificate
  API-->>Client: Signed download URL
```

## Data model sketch

```mermaid
erDiagram
  USER ||--o| CLIENT_PROFILE : has
  USER ||--o| PRACTITIONER_PROFILE : has
  PRACTITIONER_PROFILE ||--o{ VERIFICATION_RECORD : "reviewed in"
  PRACTITIONER_PROFILE ||--o{ EVIDENCE_DOCUMENT : uploads
  PRACTITIONER_PROFILE ||--o{ PRACTITIONER_SERVICE : offers
  SERVICE ||--o{ PRACTITIONER_SERVICE : "offered as"
  PRACTITIONER_PROFILE ||--o{ AVAILABILITY_RULE : sets
  PRACTITIONER_PROFILE ||--o{ AVAILABILITY_BLOCK : sets
  CLIENT_PROFILE ||--o{ BOOKING : makes
  PRACTITIONER_SERVICE ||--o{ BOOKING : "booked as"
  RECURRING_SCHEDULE ||--o{ BOOKING : generates
  CLIENT_PROFILE ||--o{ RECURRING_SCHEDULE : sets
  BOOKING ||--o| VIDEO_ROOM : uses
  VIDEO_ROOM ||--o{ ATTENDANCE_EVENT : records
  BOOKING ||--o{ PAYMENT : "paid by"
  RECURRING_SCHEDULE ||--o{ PAYMENT : "charged by"
  PAYMENT ||--o{ REFUND : "refunded by"
  CLIENT_PROFILE ||--o{ CONVERSATION : in
  PRACTITIONER_PROFILE ||--o{ CONVERSATION : in
  CONVERSATION ||--o{ MESSAGE : contains
  BOOKING ||--o| TEST_ATTEMPT : "for test booking"
  TEST_INSTRUMENT ||--o{ TEST_ATTEMPT : "taken as"
  TEST_ATTEMPT ||--o{ TEST_ANSWER : contains
  TEST_ATTEMPT ||--o| CERTIFICATE : produces
  USER ||--o{ AUDIT_LOG : "acts in"
  USER ||--o{ NOTIFICATION : receives
```

| Entity | Key fields | Owner / access | Retention |
| :---- | :---- | :---- | :---- |
| User | id, email, role, 2FA (admins) | Self; admins | Until deletion |
| PractitionerProfile | status (invited, pending, approved, suspended, expired, rejected), bio, languages, specialties, licence expiry, Paystack subaccount code | Practitioner edits non-credential fields; admins all | While practitioner is active + 6 years (to confirm) |
| VerificationRecord | reviewer, checklist results, decision, reason, dates | Admins only | 6 years (to confirm) |
| EvidenceDocument | R2 key, type, uploaded at | Practitioner (own), admins | Same as verification |
| Booking | status (held, pending_payment, confirmed, cancelled, completed, client_no_show, practitioner_no_show, technical_failure, needs_review), start/end UTC, price kobo, service type | Client, practitioner, admins | Anonymised on client deletion |
| RecurringSchedule | rule (day, time, frequency), price, status (active, paused, ended), next charge date, Paystack authorization reference | Client, practitioner (read), admins | Ended schedules anonymised on deletion |
| Payment | provider reference (unique), amount, commission, practitioner share, status, idempotency key | Admins; client sees own receipts | 6 years anonymised |
| Refund | payment, amount, reason, requested by, decided by, status | Client (own), admins | 6 years anonymised |
| VideoRoom / AttendanceEvent | Daily room name, event type, participant role, timestamp, provider session ID | System; admins | 1 year |
| Conversation / Message | participants; message body, client message ID (unique), sent at, read at | Only the two participants; admins only for reported messages | Deleted with client account |
| TestInstrument | definition (questions, scoring, risk items), version, approved practitioners | Admins | Indefinite |
| TestAttempt / TestAnswer | consent version, answers, score (psychologist only), risk flag, status | Client (answers only), psychologist, admins via audit | Deleted with client account |
| Certificate | unique certificate ID, issued at, PDF key | Client | Deleted with client account |
| AuditLog | actor, action, target, reason, timestamp | Admins, append-only | 2 years |

## API and integration contracts

**Conventions:** JSON over HTTPS under `/v1`. Auth via Better Auth session cookie (HttpOnly, Secure, SameSite=Lax). Errors use `{ "error": { "code": "SLOT_TAKEN", "message": "..." } }` with stable codes. All money as integer kobo. All times ISO 8601 UTC. Mutating endpoints that touch money accept an `Idempotency-Key` header; a repeated key returns the first response.

| Area | Main endpoints / events |
| :---- | :---- |
| Discovery | `GET /v1/practitioners?service=&language=&feeMax=&from=` · `GET /v1/practitioners/:id` · `GET /v1/practitioners/:id/slots?from=&to=` |
| Booking | `POST /v1/bookings` (hold slot, returns Paystack checkout URL) · `GET /v1/bookings` · `POST /v1/bookings/:id/cancel` · `POST /v1/bookings/:id/reschedule` · `GET /v1/bookings/:id/join` (returns room URL and personal token inside the window) |
| Recurring | `POST /v1/schedules` · `PATCH /v1/schedules/:id` (pause, resume, change) · `DELETE /v1/schedules/:id` |
| Refunds | `POST /v1/refund-requests` · `GET /v1/refund-requests` · admin `POST /v1/admin/refund-requests/:id/decision` |
| Chat (REST) | `GET /v1/conversations` · `GET /v1/conversations/:id/messages?before=` |
| Chat (Socket.IO) | Client → server: `message:send { conversationId, clientMessageId, body }`, `message:read`. Server → client: `message:new`, `message:ack { clientMessageId, id }`, `conversation:updated`. Socket auth uses the session cookie; each socket joins only rooms for its own conversations |
| Testing | `GET /v1/test-attempts/:id` · `PUT /v1/test-attempts/:id/answers/:questionId` · `POST /v1/test-attempts/:id/submit` · psychologist `GET /v1/practitioner/test-attempts/:id` (with score) · `POST /v1/practitioner/test-attempts/:id/complete` · `GET /v1/certificates/:id` |
| Practitioner | `PATCH /v1/practitioner/profile` · `PUT /v1/practitioner/availability` · `POST /v1/practitioner/blocks` · `PUT /v1/practitioner/payout-account` · `GET /v1/practitioner/earnings` |
| Admin | `POST /v1/admin/invitations` · `GET /v1/admin/practitioners/:id/verification` · `POST /v1/admin/practitioners/:id/decision` · `GET /v1/admin/reconciliation?date=` · `GET /v1/admin/audit-log` |
| Webhooks in | `POST /webhooks/paystack`: verify `x-paystack-signature` (HMAC-SHA512 of raw body with secret key), then re-verify the transaction via Paystack's verify endpoint before acting · `POST /webhooks/daily`: verify Daily's webhook signature; dedupe on event type + session ID |
| Outbound | Paystack: initialize transaction (with `subaccount`), charge authorization, refund, create subaccount, resolve account number · Daily: create room (private, recording off, expiry), create meeting token (`exp`, `eject_at_token_exp`), get meeting participants (fallback) · Resend: send email |

**Webhook processing rule:** store every incoming event (provider, event ID, payload hash) first; process inside a transaction; a unique constraint on the provider event ID makes duplicates no-ops; respond 200 only after storing.

## User flows

### Single booking and payment

```mermaid
flowchart TD
  A["Client picks practitioner and slot"] --> B{"Signed in and email verified?"}
  B -- No --> B1["Sign in / verify email"] --> A
  B -- Yes --> C["POST booking: hold slot 10 min"]
  C --> D{"Slot still free?"}
  D -- No --> D1["Show 'slot just taken', suggest next slots"] --> A
  D -- Yes --> E["Review time, price, refund policy, consent"]
  E --> F["Redirect to Paystack checkout"]
  F --> G{"Payment result"}
  G -- Abandoned --> G1["Hold expires after 10 min, slot freed"]
  G -- Failed --> G2["Show reason, allow retry while hold lasts"] --> F
  G -- Success --> H["Webhook or verify call confirms payment"]
  H --> I{"Verified with Paystack?"}
  I -- No --> I1["Keep pending, reconciliation job re-checks every 5 min for 1 h, then flags admin"]
  I -- Yes --> J["Booking confirmed, Daily room created"]
  J --> K["Confirmation email and in-app notice to both"]
```

### Session attendance and outcome

```mermaid
flowchart TD
  A["Reminders at 24 h and 1 h"] --> B["Join window opens 10 min before"]
  B --> C["Each person opens the in-app call with a personal token"]
  C --> D["Daily webhooks record joins and leaves"]
  D --> E{"After scheduled end + 15 min"}
  E --> F{"Who joined?"}
  F -- "Both, overlap at least 10 min" --> G["Completed"]
  F -- "Practitioner only" --> H["Client no-show: no refund"]
  F -- "Client only" --> I["Practitioner no-show: full refund offered, admin alerted"]
  F -- "Both, under 10 min overlap with drop events" --> J["Technical failure: free rebook or refund offered"]
  F -- "No events received" --> K["Query Daily participants API"]
  K --> L{"Data found?"}
  L -- Yes --> F
  L -- No --> M["Needs review by admin"]
```

### Recurring schedule and monthly charge

```mermaid
flowchart TD
  A["Client picks day, time, frequency"] --> B["Show sessions in first period, amount, next charge date"]
  B --> C["First payment through Paystack checkout, card saved"]
  C --> D{"Authorization reusable?"}
  D -- No --> D1["Explain card can't be saved; offer single bookings"]
  D -- Yes --> E["Schedule active, slots reserved"]
  E --> F["Charge date: worker charges saved card"]
  F --> G{"Charge succeeds?"}
  G -- Yes --> H["Sessions for the period confirmed, receipt sent"]
  H --> F
  G -- No --> I["Notify client, retry daily for 3 days"]
  I --> J{"Paid within 3 days?"}
  J -- Yes --> H
  J -- No --> K["Release the period's slots, pause schedule, notify both"]
  K --> L["Client updates card and resumes"] --> F
```

### Online test

```mermaid
flowchart TD
  A["Client books test with approved psychologist"] --> B["Reads purpose, fee, preparation; gives test consent"]
  B --> C["Pays (same as single booking)"]
  C --> D["Test window opens"]
  D --> E["Client answers; each answer autosaves"]
  E --> F{"Risk item answered above threshold?"}
  F -- Yes --> F1["Show crisis contacts now; alert psychologist within 1 min"]
  F1 --> G
  F -- No --> G["Client submits"]
  G --> H["Score calculated, visible only to psychologist"]
  H --> I["Psychologist explains results in session or chat"]
  I --> J["Psychologist marks complete"]
  J --> K["Certificate issued to client"]
  D --> X{"Window closes before submit?"}
  X -- Yes --> X1["Attempt expires; psychologist decides to reopen or not"]
```

### Practitioner onboarding

```mermaid
flowchart TD
  A["Admin sends invite"] --> B{"Invite used within 7 days?"}
  B -- No --> B1["Invite expires; admin can resend"]
  B -- Yes --> C["Practitioner sets password, uploads evidence"]
  C --> D["Admin reviews against checklist"]
  D --> E{"Decision"}
  E -- "More evidence" --> C
  E -- Reject --> E1["Rejected with reason"]
  E -- Approve --> F["Practitioner completes profile, services, availability, bank account"]
  F --> G{"Bank account verified and subaccount created?"}
  G -- No --> G1["Fix bank details"] --> F
  G -- Yes --> H["Published in directory"]
  H --> I["Daily job checks licence expiry"]
  I --> J{"Expired?"}
  J -- Yes --> J1["Hidden, no new bookings, admin and practitioner notified"]
```

### Refund request

```mermaid
flowchart TD
  A["Client requests refund with reason"] --> B["Admin sees request, policy outcome suggested"]
  B --> C{"Decision"}
  C -- Decline --> C1["Client told reason"]
  C -- Approve --> D["Refund via Paystack with idempotency key"]
  D --> E{"Paystack accepts?"}
  E -- No --> E1["Retry; after 3 failures flag admin"]
  E -- Yes --> F["Refund pending until Paystack confirms"]
  F --> G["Client notified, receipt sent, practitioner share adjusted"]
```

## Use case diagram

```mermaid
flowchart LR
  Client(["Client"])
  Prac(["Practitioner"])
  Psy(["Psychologist"])
  Admin(["Admin"])
  Paystack(["Paystack"])
  Daily(["Daily"])

  subgraph Eunoia["Eunoia system"]
    UC1(("Manage account FR-1 to FR-6"))
    UC2(("Browse and match FR-7 to FR-11"))
    UC3(("Book and pay FR-12 to FR-18"))
    UC4(("Recurring schedule FR-19 to FR-22"))
    UC5(("Attend video session FR-24 to FR-28"))
    UC6(("Chat FR-29 to FR-33"))
    UC7(("Take online test FR-35 to FR-36, FR-38"))
    UC8(("Score and certify test FR-37, FR-39"))
    UC9(("Manage profile, availability, payouts FR-40 to FR-44"))
    UC10(("Invite and verify practitioners FR-45 to FR-49"))
    UC11(("Manage bookings, refunds, reconciliation FR-17, FR-23, FR-50"))
    UC12(("Approve test instruments FR-34"))
    UC13(("Audit and notifications FR-51, FR-52"))
  end

  Client --- UC1
  Client --- UC2
  Client --- UC3
  Client --- UC4
  Client --- UC5
  Client --- UC6
  Client --- UC7
  Prac --- UC1
  Prac --- UC5
  Prac --- UC6
  Prac --- UC9
  Psy --- UC8
  Psy --- UC9
  Admin --- UC10
  Admin --- UC11
  Admin --- UC12
  Admin --- UC13
  UC3 --- Paystack
  UC4 --- Paystack
  UC11 --- Paystack
  UC5 --- Daily
```

Every FR from FR-1 to FR-52 maps to a use case above; FR-53 to FR-56 are out of scope.

## Unhappy paths

| ID | Scenario | Impact | Intended behaviour | Covered by |
| :---- | :---- | :---- | :---- | :---- |
| <a id="up-1"></a>UP-1 | Payment succeeds but the Paystack webhook never arrives | Client paid, booking not confirmed | Client return page calls verify; reconciliation job re-verifies pending payments every 5 min for 1 h, then flags admin | [M4-T3](04-requirements.md#m4-t3) |
| <a id="up-2"></a>UP-2 | Duplicate or out-of-order webhooks | Double confirmation or wrong status | Store event ID with unique constraint; status transitions only move forward | [M4-T3](04-requirements.md#m4-t3), [M5-T3](04-requirements.md#m5-t3) |
| <a id="up-3"></a>UP-3 | Forged webhook | Free bookings, fake attendance | Signature check; Paystack events re-verified via API before acting | [M4-T3](04-requirements.md#m4-t3), [M5-T3](04-requirements.md#m5-t3) |
| <a id="up-4"></a>UP-4 | Two clients try to book the same slot, or one double-clicks | Double booking | Unique constraint on practitioner + start time for active holds/bookings; idempotency key on booking creation | [M4-T1](04-requirements.md#m4-t1) |
| <a id="up-5"></a>UP-5 | Client abandons checkout | Slot blocked | Hold expires after 10 min | [M4-T1](04-requirements.md#m4-t1) |
| <a id="up-6"></a>UP-6 | Practitioner suspended or licence expires with future bookings | Clients booked with ineligible practitioner | Future bookings cancelled with full refunds, recurring ended, clients notified and offered alternatives | [M2-T4](04-requirements.md#m2-t4), [M2-T5](04-requirements.md#m2-t5) |
| <a id="up-7"></a>UP-7 | Practitioner doesn't show up | Client loses session | Attendance sets practitioner no-show; full refund offered automatically; admin alerted | [M5-T3](04-requirements.md#m5-t3) |
| <a id="up-8"></a>UP-8 | Client doesn't show up | Dispute | Outcome client no-show, no refund per policy; admin can override with reason | [M5-T3](04-requirements.md#m5-t3) |
| <a id="up-9"></a>UP-9 | Daily is down or room creation fails | Session can't happen | Room created at confirmation with retries; if still unavailable at session time, both are told, free rebook or refund offered, admin alerted | [M5-T5](04-requirements.md#m5-t5) |
| <a id="up-10"></a>UP-10 | Connection drops mid-session | Interrupted session | Rejoin from the session page with the same token within the window | [M5-T2](04-requirements.md#m5-t2) |
| <a id="up-11"></a>UP-11 | Monthly charge fails | Unpaid sessions | Retry 3 days with notices, then release slots and pause | [M7-T3](04-requirements.md#m7-t3) |
| <a id="up-12"></a>UP-12 | Saved card expires or authorization isn't reusable | Charges will fail | Warn 7 days before charge date if card expiry is before it; prompt to update card | [M7-T3](04-requirements.md#m7-t3) |
| <a id="up-13"></a>UP-13 | Practitioner changes fee while clients have recurring schedules | Surprise charge | Existing schedules keep their price until the client accepts the new one | [M7-T4](04-requirements.md#m7-t4) |
| <a id="up-14"></a>UP-14 | Refund after the practitioner's share has already settled | Eunoia out of pocket | Refund from Eunoia's balance; practitioner share recorded as owed and deducted from future earnings; behaviour to confirm with Paystack ([Q-10](05-assumptions-risks-questions.md#q-10)) | [M4-T6](04-requirements.md#m4-t6) |
| <a id="up-15"></a>UP-15 | Chat message sent while connection is flaky | Lost or duplicate messages | Client-side outbox with client message ID; server dedupes; ack updates status | [M6-T2](04-requirements.md#m6-t2), [M6-T3](04-requirements.md#m6-t3) |
| <a id="up-16"></a>UP-16 | Client discloses risk of harm in chat | Safety | Permanent crisis notice; practitioner follows the escalation protocol; report-to-admin route | [M6-T5](04-requirements.md#m6-t5) |
| <a id="up-17"></a>UP-17 | Test answer indicates risk of harm | Safety | Crisis contacts shown immediately; psychologist alerted within 1 min; logged | [M8-T4](04-requirements.md#m8-t4) |
| <a id="up-18"></a>UP-18 | Test abandoned or connection lost midway | Lost work | Each answer autosaves; resume until window closes | [M8-T3](04-requirements.md#m8-t3) |
| <a id="up-19"></a>UP-19 | Client tries to fetch scores directly from the API | Results seen without interpretation | Client endpoints never return scores; tested | [M8-T4](04-requirements.md#m8-t4) |
| <a id="up-20"></a>UP-20 | User A requests user B's booking, chat or test by ID | Data breach | Ownership check on every resource; automated cross-account tests | [M1-T6](04-requirements.md#m1-t6) |
| <a id="up-21"></a>UP-21 | Brute-force or credential-stuffing sign-in | Account takeover | Rate limits and temporary lockout; admins on 2FA | [M1-T5](04-requirements.md#m1-t5) |
| <a id="up-22"></a>UP-22 | Verification email not received or email mistyped | Can't book | Resend link; change email before verifying | [M1-T5](04-requirements.md#m1-t5) |
| <a id="up-23"></a>UP-23 | Client deletes account with upcoming bookings or an active schedule | Orphaned bookings, unpaid practitioners | Deletion blocked until bookings are cancelled (policy applies) and schedule ended; then cascade delete | [M1-T11](04-requirements.md#m1-t11), [M6-T6](04-requirements.md#m6-t6) |
| <a id="up-24"></a>UP-24 | Client in another timezone; practitioner changes timezone | Wrong-time sessions | UTC storage; times shown in viewer's timezone with label | [M2-T7](04-requirements.md#m2-t7), [M4-T1](04-requirements.md#m4-t1) |
| <a id="up-25"></a>UP-25 | Malicious or oversized evidence upload | Malware, storage abuse | Allow only PDF/JPG/PNG up to 10 MB; private bucket; downloads as attachments via signed URL | [M2-T2](04-requirements.md#m2-t2) |
| <a id="up-26"></a>UP-26 | Admin suspends or refunds by mistake | Harm to practitioner or money loss | Confirmation with reason; reactivation path; refunds need a second confirmation | [M2-T3](04-requirements.md#m2-t3), [M4-T6](04-requirements.md#m4-t6) |
| <a id="up-27"></a>UP-27 | Bad deploy | Outage | One-click rollback on Railway; migrations are backward compatible (expand, then contract) | [M1-T3](04-requirements.md#m1-t3), [M10-T2](04-requirements.md#m10-t2) |
| <a id="up-28"></a>UP-28 | Database loss or corruption | Data loss | Daily backups, tested restore | [M9-T4](04-requirements.md#m9-t4) |
| <a id="up-29"></a>UP-29 | Email provider daily cap hit | Missed reminders | Email queue with retries; alert at 80% of daily cap; upgrade plan before launch if needed | [M1-T8](04-requirements.md#m1-t8) |
| <a id="up-30"></a>UP-30 | Slow or expensive mobile data | Users give up | Server rendering, small bundles, no auto-playing media; chat works on 3G | [M1-T10](04-requirements.md#m1-t10), [M9-T3](04-requirements.md#m9-t3) |
| <a id="up-31"></a>UP-31 | Practitioner changes availability after slots are booked | Conflicts | Existing bookings kept; blocking a booked slot needs confirmation and refunds the client | [M2-T7](04-requirements.md#m2-t7) |
| <a id="up-32"></a>UP-32 | Monthly charge job runs twice | Double charge | Idempotency key per schedule and period; unique constraint on payments | [M7-T2](04-requirements.md#m7-t2) |
| <a id="up-33"></a>UP-33 | Person in crisis lands on the site | Safety | Crisis page reachable from every page; booking flow isn't presented as urgent help | [M3-T1](04-requirements.md#m3-t1) |
| <a id="up-34"></a>UP-34 | Practitioner's bank details are wrong | Payouts fail | Account name resolved via Paystack before saving; publication blocked until valid | [M2-T8](04-requirements.md#m2-t8) |
| <a id="up-35"></a>UP-35 | Daily attendance webhooks missing | Wrong outcome | Fallback: query Daily for participants after session; else "needs review" | [M5-T3](04-requirements.md#m5-t3) |
| <a id="up-36"></a>UP-36 | Reminder or job queue backs up | Late reminders | Job metrics and alert if any job waits more than 10 min | [M1-T9](04-requirements.md#m1-t9) |

## Security, privacy, and compliance

### Threat model

| Attacker | Target | How | Controls |
| :---- | :---- | :---- | :---- |
| Outsider | Client accounts | Credential stuffing, phishing | Rate limits, lockout, breached-password check (Better Auth plugin), email notice on password change |
| Signed-in client | Other clients' data | Changing IDs in requests (broken access control) | Ownership checks, UUIDs, cross-account tests ([NFR-7](#nfr-7)) |
| Anyone | Free sessions | Forged payment webhooks, replayed join tokens | Signature checks + API re-verification; per-person expiring tokens |
| Malicious practitioner | Client data beyond their clients | Querying clients they've never booked | Chat and booking queries scoped to existing bookings |
| Insider (admin) | Chat and test content | Browsing sensitive data | Admins can't read chat except reported messages; scores visible only to the psychologist; every sensitive read logged |
| Supply chain | Build and dependencies | Compromised npm package | Lockfile, Dependabot, `pnpm audit` in CI, minimal dependencies |
| Uploader | Admin reviewers | Malicious files | Type and size allowlist; served as downloads from a separate domain (R2) |
| Browser attacker | Sessions | XSS, CSRF | React escaping, strict Content Security Policy, SameSite cookies, CSRF protection on state-changing requests |

### Sensitive data inventory

| Data | Sensitivity | Where | Who can see |
| :---- | :---- | :---- | :---- |
| Chat messages | High (health) | Postgres | The two participants; admins only for reported messages |
| Test answers and scores | High (health) | Postgres | Client (answers), psychologist (answers + score) |
| Preferences (needs) | High (health) | Postgres | Client; used for ranking only |
| Booking history | Medium (reveals care) | Postgres | Client, practitioner, admins |
| Practitioner identity documents | High (identity) | R2 | Practitioner, admins |
| Payment references | Medium | Postgres | Admins; client sees own receipts. No card data ever stored |
| Contact details | Medium | Postgres | Self, admins, practitioner sees client's name only |

Pre-launch compliance items (from [GW-1](01-overview.md#groundwork)): privacy notice, consent records, data protection impact assessment, cross-border transfer basis for Railway (EU), Daily, Resend, Sentry and PostHog, and NDPC registration if required.

## Observability and operations

- **Logging:** structured JSON logs (pino) with request ID and user ID; a redaction list strips message bodies, answers, preference text, tokens and emails.
- **Errors:** Sentry on web, API and worker; personal data scrubbing on.
- **Metrics and alerts:** webhook failures, Paystack verify failures, unreconciled payments older than 1 hour, job queue delay over 10 minutes, failed monthly charges, Daily room creation errors, uptime checks on web and API health endpoints. Alerts go to a team email/Slack channel.
- **Deploys:** GitHub → Railway, staging first, then production after checks pass. Rollback is redeploying the previous build. Database migrations follow expand-then-contract so the previous build keeps working.
- **Backups:** daily Postgres backups (Railway), 14-day retention, plus a weekly logical dump to R2; restore drill before launch.
- **Runbooks:** payment mismatch, Daily outage, practitioner suspension, data deletion request, security incident ([M10-T2](04-requirements.md#m10-t2)).

## Testing strategy

| Level | What | Tools |
| :---- | :---- | :---- |
| Unit | Pricing and refund policy, slot generation, recurring period maths, test scoring, timezone handling | Vitest |
| Integration | API against a real Postgres: booking holds, payment webhooks (signed fixtures), refunds, attendance outcome rules, chat persistence, access control for every resource | Vitest + Testcontainers or CI Postgres service |
| Provider contract | Paystack and Daily in test mode: checkout, charge authorization, refunds, subaccounts, room and token creation, webhook delivery | Paystack test keys, Daily dev account, webhook tunnel |
| End-to-end | Critical journeys: book and pay; join session; chat; recurring setup; refund request; admin verification; test and certificate | Playwright |
| Load | 50 concurrent API users; 200–500 concurrent chat sockets | k6 |
| Security | Access-control test suite, dependency audit, OWASP ZAP baseline scan, manual review of auth and webhooks | CI + manual |
| Accessibility and devices | axe checks; low-end Android on throttled network | axe, Playwright, real devices |

**Must always pass before deploy:** payment webhook idempotency, booking double-booking, access-control suite, refund flow, monthly charge idempotency, test-score visibility.

Next: [Requirements](04-requirements.md)
