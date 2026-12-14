# Architecture

How the system meets the [requirements](03-requirements.md), built on the approved stack in [02-tech-stack.md](02-tech-stack.md). The work to build it is in the [delivery plan](05-delivery-plan.md).

Sections most likely to change: payment flows (pending Paystack confirmations, [Q-10](06-assumptions-risks-questions.md#q-10)) and online testing (pending instrument approval, [Q-7](06-assumptions-risks-questions.md#q-7)).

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
    API["API (NestJS + Socket.IO)"]
    WRK["Worker (BullMQ jobs)"]
    RD[("Redis: jobs and cache")]
    DB[("PostgreSQL")]
  end

  subgraph External["External services"]
    FB["Firebase Authentication"]
    PS["Paystack"]
    DY["Daily"]
    GS["Gmail SMTP (current)"]
    RS["Resend (proposed alternative; awaiting approval)"]
    TM["Termii SMS (proposed; awaiting approval)"]
    R2["Railway Storage Bucket"]
    SE["Sentry / PostHog"]
    AI["OpenRouter (LLM)"]
    GE["Gemini Embedding"]
  end

  C --> WEB
  P --> WEB
  A --> WEB
  C -->|"sign-in and ID token"| FB
  P -->|"sign-in and ID token"| FB
  A -->|"sign-in and ID token"| FB
  WEB -->|"REST (HTTPS), Bearer ID token"| API
  API -->|"verify ID tokens (Firebase Admin)"| FB
  C -.->|"WebSocket chat"| API
  P -.->|"WebSocket chat"| API
  API --> DB
  WRK --> DB
  API -->|"outbox relay, cache, rate limits"| RD
  WRK -->|"take jobs"| RD
  API -->|"checkout, refunds, transfers"| PS
  PS -->|"webhooks"| API
  API -->|"create rooms, tokens"| DY
  DY -->|"attendance webhooks"| API
  C -->|"video call (Daily SDK in web app)"| DY
  P -->|"video call (Daily SDK in web app)"| DY
  WRK -->|"monthly charges"| PS
  WRK -->|"queued email"| GS
  WRK -.->|"proposed alternative"| RS
  WRK -.->|"proposed SMS"| TM
  API -->|"presigned URLs"| R2
  C -->|"upload/download via presigned URL"| R2
  P -->|"upload/download via presigned URL"| R2
  WEB --> SE
  API -->|"needs extraction, crisis check (zero retention)"| AI
  API -->|"embeddings"| GE
  WRK -->|"profile embeddings"| GE
  API --> SE
```

| Component | Responsibility | Boundary rules |
| :---- | :---- | :---- |
| Web (Next.js) | All screens for clients, practitioners and admins; public pages rendered on the server | Talks only to the API; holds no secrets except public keys |
| API (NestJS) | Business rules, Firebase ID-token verification, REST endpoints, Socket.IO chat, webhook receivers | The only service that writes to the database on user request; roles and profile data are owned by Wellora |
| Firebase Authentication | Email/password identity, email verification, password reset, Firebase ID tokens | Client uses the Firebase SDK; API verifies tokens with Firebase Admin; no Firebase credentials are stored in PostgreSQL |
| Worker | Scheduled and retried jobs: reminders, monthly charges, payment reconciliation, licence expiry, attendance fallback, deletion | Same codebase as the API, separate process; every job is idempotent |
| PostgreSQL | System of record, including the job outbox table | Accessed only by API and worker; always wins over the cache |
| Redis | BullMQ job queue, short-lived cache (directory, slot lists), rate-limit counters; later the Socket.IO adapter | `noeviction` with persistence; every cache key has an expiry time; memory alert at 70% |
| Paystack | Card payments into Wellora's balance, saved-card charges, refunds, transfers to practitioners, transfer approval callbacks | Behind `PaymentProvider` and `PayoutProvider` interfaces; Flutterwave is the planned `PaymentProvider` fallback, not built for the MVP |
| Daily | Video rooms, join tokens, attendance webhooks; call screen via Daily SDK inside the web app | Behind `VideoProvider` interface (server) and a `VideoCall` component (web) |
| Gmail SMTP | Current transactional email provider | Behind `EmailProvider`; credentials are environment-only; send through Redis-backed queue with a configured daily attempt cap |
| Resend | Proposed email-provider alternative; awaiting approval | Behind `EmailProvider`; not the current provider |
| Termii | Proposed transactional SMS and phone verification; awaiting approval | Behind `SmsProvider`; Africa's Talking is the planned fallback; no health or practitioner details in SMS |
| Storage bucket | Practitioner evidence documents and certificates; chat voice notes proposed pending approval (Railway Storage Bucket in beta; Google Cloud Storage from launch) | Private bucket behind a `FileStorage` interface; access only through short-lived presigned URLs |
| OpenRouter / Gemini | Language model for needs extraction and crisis check; embeddings for descriptions and practitioner profiles | Behind `LlmProvider` and `EmbeddingProvider`; called only after consent; zero-retention settings enforced in the adapter |

## Critical path views

The diagram above is the full map. The views below split it into the nine critical paths, each showing only the components that path touches. Steps are numbered in time order. Solid arrows are requests; dashed arrows are responses or events that arrive later (webhooks, socket pushes). Only the failure branch that matters most for each path is drawn; the rest are in [Unhappy paths](#unhappy-paths).

| Path | Requirements | Components |
| :---- | :---- | :---- |
| [CP-1 Practitioner onboarding](#cp-1-practitioner-onboarding-and-verification) | FR-43, FR-45–FR-48 | Web, API, Postgres, Storage bucket, Paystack, Worker, Gmail SMTP |
| [CP-2 Discover, book and pay](#cp-2-discover-book-and-pay) | FR-9–FR-15 | Web, API, Postgres, Paystack, Worker, Gmail SMTP |
| [CP-3 Video session and attendance](#cp-3-video-session-and-attendance) | FR-24–FR-28 | Web (Daily SDK), API, Daily, Postgres, Worker |
| [CP-4 Chat](#cp-4-chat) | FR-29–FR-33, FR-87, FR-88 (voice notes proposed pending approval) | Web, API (Socket.IO), Postgres, Worker, Gmail SMTP; Storage bucket for proposed voice notes |
| [CP-5 Cancel and refund](#cp-5-cancel-and-refund) | FR-16, FR-17 | Web, API, Postgres, Paystack, Worker |
| [CP-6 Monthly recurring charge](#cp-6-monthly-recurring-charge) | FR-19–FR-21 | Worker, Postgres, Paystack, Gmail SMTP |
| [CP-7 Online test to certificate](#cp-7-online-test-to-certificate) | FR-35–FR-39 | Web, API, Postgres, Worker, Storage bucket |
| [CP-8 AI recommendation](#cp-8-ai-recommendation) | FR-63–FR-68 | Web, API, OpenRouter, Gemini, Postgres (pgvector) |
| [CP-9 Practitioner payout](#cp-9-practitioner-payout) | FR-79–FR-86 | Practitioner web, API, Postgres, Worker, Paystack |

### CP-1 Practitioner onboarding and verification

```mermaid
sequenceDiagram
  autonumber
  actor Admin
  actor Prac as Practitioner
  participant Web
  participant API
  participant DB as Postgres
  participant R2 as Storage bucket
  participant PS as Paystack
  participant Wk as Worker

  Admin->>Web: Create invite
  Web->>API: POST /admin/invitations
  API->>DB: Save single-use invite, 7-day expiry
  API->>Wk: Queue invite email
  Prac->>Web: Open invite, set password
  Web->>API: Accept invite
  API-->>Web: Presigned upload URLs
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
    API->>PS: Create transfer recipient
    API->>DB: Store recipient code, publish profile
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
  API->>PS: Initialize transaction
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
  Wk->>DB: Schedule outcome job for end plus 15 min
  Client->>Web: Open session page (window opens 10 min before)
  Web->>API: GET /bookings/id/join
  API->>DB: Check booking, role and time window
  API->>DY: Create meeting token, expires at window end
  API-->>Web: Room URL and token
  Web->>DY: Join call inside Wellora
  Prac->>DY: Joins the same way
  DY-->>API: participant joined and left webhooks
  API->>DB: Store attendance events, dedupe
  Note over API,Wk: The API only stores events. It does not message the worker per event
  Wk->>DB: Scheduled job runs, reads all events, works out the outcome
  alt No attendance events received
    Wk->>DY: Fetch participants for the room
  end
  alt Practitioner no-show or technical failure
    Wk-->>Client: Offer full refund or free rebook
  end
```

**Session outcome rules** (applied by the worker after the scheduled end plus 15 minutes):

| What the attendance events show | Outcome | What happens |
| :---- | :---- | :---- |
| Both joined and were together for at least 10 minutes | Completed | Client can rate the practitioner |
| Only the practitioner joined | Client no-show | No refund, per policy |
| Only the client joined | Practitioner no-show | Full refund or free rebook offered; admin alerted |
| Both joined but were together for under 10 minutes, with drop events | Technical failure | Free rebook or refund offered |
| No events received | Fetch participants from Daily and re-apply these rules | If still nothing: needs review by an admin |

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
  API->>DB: Check they share a paid booking and the chat is open, save message, dedupe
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

Voice notes: the web app asks the API for a presigned upload URL, uploads the recording to the storage bucket, then sends `message:send` with the file key and duration. The API checks the file exists and is within the size and length limit before saving.

Closing a chat: the practitioner calls `POST /v1/conversations/:id/close`. The API marks it closed, audits it and emits `conversation:updated` to both sides. Later sends are rejected with `CONVERSATION_CLOSED`. Reopening works the same way.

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

  Note over Wk: One delayed job per schedule, set for 3 days before the period's first session
  Wk-->>Client: Notice 2 days before charge with amount and card
  Wk->>DB: Claim schedule and period with idempotency key
  Wk->>PS: Charge saved card
  alt Charge succeeds
    PS-->>Wk: Success
    Wk->>DB: Confirm the period's sessions, queue next charge job
    Wk-->>Client: Receipt
  else Charge pending
    PS-->>Wk: Pending
    Wk->>DB: Sessions awaiting payment, wait for webhook or verify
  else Charge fails
    PS-->>Wk: Declined with reason
    Wk->>DB: Schedule past due, sessions awaiting payment and not joinable
    Wk-->>Client: Payment failed, pay now or update card
    opt Decline a retry might fix
      Wk->>PS: Retry after 24 hours, then after 48 hours
    end
    alt Client pays or a retry succeeds
      Wk->>DB: Confirm sessions, clear past due
    else Still unpaid after last attempt
      Wk->>DB: Cancel the period's sessions, release slots, pause schedule
      Wk-->>Client: Schedule paused, practitioner notified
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
  participant R2 as Storage bucket

  Note over Client,API: Test booked and paid as in CP-2
  Client->>Web: Open test, give consent
  Web->>API: Save consent with version
  loop Each question
    Web->>API: Save answer
    API->>DB: Autosave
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
  API-->>Client: Presigned download URL
```

### CP-8 AI recommendation

```mermaid
sequenceDiagram
  autonumber
  actor Client
  participant Web
  participant API
  participant OR as OpenRouter
  participant GE as Gemini Embedding
  participant DB as Postgres with pgvector

  Client->>Web: Give AI consent, describe what is going on
  Web->>API: POST /v1/match with description
  API->>OR: Crisis check (zero retention)
  alt Crisis signs found
    API-->>Web: Show crisis contacts now
  else No crisis signs
    API->>OR: Extract needs to fixed schema plus short summary
    API->>GE: Embed summary (768 dimensions)
    API->>DB: Cosine search over practitioner embeddings with filters
    API->>DB: Combine similarity, needs match, weighted rating, availability
    API->>DB: Log model and prompt versions, drop raw text
    API-->>Web: Editable needs and 3 to 5 practitioners with reasons
  end
  alt AI service fails or is slow
    API-->>Web: Filter-based results instead
  end
  Note over API,GE: Practitioner profiles are embedded by the worker when profiles change
```

### CP-9 Practitioner payout

```mermaid
sequenceDiagram
  autonumber
  actor Prac as Practitioner
  participant Web
  participant API
  participant DB as Postgres
  participant Wk as Worker
  participant PS as Paystack

  Note over API,DB: At payment (CP-2) the practitioner share is recorded as Upcoming
  Wk->>DB: Session outcome completed, share moves to In refund window
  Wk->>DB: Schedule release job for the end of the refund window
  alt Refund approved inside the window
    API->>DB: Share reversed, nothing to claw back
  else Window closes with no open request or review
    Wk->>DB: Share moves to Available
  end
  Prac->>Web: Open earnings page
  Web->>API: GET earnings
  API-->>Web: Totals per stage, days left per session, payout history
  Prac->>Web: Press Withdraw (or weekly auto-payout job starts here)
  Web->>API: POST payout with idempotency key
  API->>DB: Check available is at least minimum and no payout in progress, lock amount
  API->>PS: Create Transfer to practitioner's recipient
  PS->>API: Transfer approval check
  API-->>PS: Approve only if it matches the pending payout
  PS-->>API: Payout succeeded or failed webhook
  alt Succeeded
    API->>DB: Shares marked Paid out, deduct any owed amount
  else Failed
    API->>DB: Amount back to Available
    API-->>Prac: Check your bank details, admin alerted
  end
```

## Data model

The **domain map** shows how the product areas connect. The ER diagrams are relationship summaries; the canonical target tables, columns, constraints, and deletion rules are specified in the schema catalogue below. Tables marked as target design are not claimed to exist in the current database.

Conventions: `PK` primary key, `FK` foreign key, `UK` unique. Money is integer kobo; times are `timestamptz` stored in UTC.

### Domain map

```mermaid
flowchart LR
  A["Accounts and practitioners<br/>USER, CLIENT_PROFILE, PRACTITIONER_PROFILE, PRACTITIONER_SERVICE"]
  B["Booking and money<br/>BOOKING, RECURRING_SCHEDULE, PAYMENT, REFUND"]
  C["Sessions and chat<br/>VIDEO_ROOM, ATTENDANCE_EVENT, CONVERSATION, MESSAGE"]
  D["Testing and reviews<br/>TEST_ATTEMPT, CERTIFICATE, REVIEW"]
  E["AI recommendations<br/>PRACTITIONER_EMBEDDING, RECOMMENDATION_LOG"]
  P["Payouts<br/>EARNING, PAYOUT, PAYOUT_SETTINGS"]
  A -->|"client books a practitioner service"| B
  B -->|"a confirmed booking gets a room"| C
  A -->|"client and practitioner chat"| C
  B -->|"a completed booking can be rated or is a test"| D
  A -->|"profiles are embedded"| E
  B -->|"each paid session creates a practitioner earning"| P
```

### Accounts and practitioners

```mermaid
erDiagram
  USER ||--o| CLIENT_PROFILE : "is a"
  USER ||--o| PRACTITIONER_PROFILE : "is a"
  PRACTITIONER_PROFILE ||--o{ VERIFICATION_RECORD : "reviewed in"
  PRACTITIONER_PROFILE ||--o{ EVIDENCE_DOCUMENT : uploads
  PRACTITIONER_PROFILE ||--o{ PRACTITIONER_SERVICE : offers
  SERVICE ||--o{ PRACTITIONER_SERVICE : "offered as"
  PRACTITIONER_PROFILE ||--o{ AVAILABILITY_RULE : sets

  USER {
    uuid id PK
    string email UK
    string role "client, practitioner or admin"
  }
  CLIENT_PROFILE {
    uuid id PK
    uuid user_id FK
    string preferred_language "ISO code, default en"
    jsonb preferences "private, used for ranking only"
  }
  PRACTITIONER_PROFILE {
    uuid id PK
    uuid user_id FK
    string profession "psychologist or occupational therapist"
    string status "invited, pending, approved, suspended, expired, rejected"
    date licence_expires_on
    string[] session_languages "ISO codes: en, pcm, yo, ig, ha; GIN index"
    string paystack_recipient_code
  }
  VERIFICATION_RECORD {
    uuid id PK
    uuid practitioner_id FK
    uuid reviewer_id FK
    string decision
    string reason
    date next_review_on
  }
  EVIDENCE_DOCUMENT {
    uuid id PK
    uuid practitioner_id FK
    string doc_type
    string object_key "storage bucket key"
  }
  SERVICE {
    uuid id PK
    string type "psychology, occupational therapy, online test"
  }
  PRACTITIONER_SERVICE {
    uuid id PK
    uuid practitioner_id FK
    uuid service_id FK
    int fee_kobo
    int duration_min
  }
  AVAILABILITY_RULE {
    uuid id PK
    uuid practitioner_id FK
    int weekday
    time start_time
    time end_time
  }
```

### Booking and money

```mermaid
erDiagram
  CLIENT_PROFILE ||--o{ BOOKING : makes
  PRACTITIONER_SERVICE ||--o{ BOOKING : "booked as"
  CLIENT_PROFILE ||--o{ RECURRING_SCHEDULE : sets
  RECURRING_SCHEDULE ||--o{ BOOKING : generates
  BOOKING ||--o{ PAYMENT : "paid by"
  RECURRING_SCHEDULE ||--o{ PAYMENT : "charged monthly by"
  PAYMENT ||--o{ REFUND : "refunded by"

  CLIENT_PROFILE {
    uuid id PK
  }
  PRACTITIONER_SERVICE {
    uuid id PK
  }
  BOOKING {
    uuid id PK
    uuid client_id FK
    uuid practitioner_service_id FK
    uuid schedule_id FK "empty for single bookings"
    string status "held, awaiting_payment, confirmed, cancelled, completed, no-show, technical_failure, needs_review"
    timestamptz start_at
    int price_kobo
  }
  RECURRING_SCHEDULE {
    uuid id PK
    uuid client_id FK
    uuid practitioner_service_id FK
    string rule "weekly or fortnightly; days and times in slots"
    int price_kobo "locked at creation"
    string status "active, past_due, paused, frozen, cancelled"
    int failed_attempts "max 3 per period"
    date next_charge_on
    string paystack_authorization
  }
  PAYMENT {
    uuid id PK
    uuid booking_id FK "single booking"
    uuid schedule_id FK "monthly charge"
    string provider_ref UK
    int amount_kobo
    int commission_kobo
    string status
  }
  REFUND {
    uuid id PK
    uuid payment_id FK
    uuid decided_by FK "admin"
    int amount_kobo
    string status "requested, approved, declined, processed"
  }
```

### Sessions and chat

```mermaid
erDiagram
  BOOKING ||--o| VIDEO_ROOM : uses
  VIDEO_ROOM ||--o{ ATTENDANCE_EVENT : records
  CLIENT_PROFILE ||--o{ CONVERSATION : "talks in"
  PRACTITIONER_PROFILE ||--o{ CONVERSATION : "talks in"
  CONVERSATION ||--o{ MESSAGE : contains

  BOOKING {
    uuid id PK
  }
  CLIENT_PROFILE {
    uuid id PK
  }
  PRACTITIONER_PROFILE {
    uuid id PK
  }
  VIDEO_ROOM {
    uuid id PK
    uuid booking_id FK "one room per booking"
    string daily_room_name UK
  }
  ATTENDANCE_EVENT {
    uuid id PK
    uuid room_id FK
    string participant_role "client or practitioner"
    string event "joined or left"
    timestamptz occurred_at
  }
  CONVERSATION {
    uuid id PK
    uuid client_id FK "unique together with practitioner"
    uuid practitioner_id FK
    string status "open or closed"
    timestamptz closed_at
  }
  MESSAGE {
    uuid id PK
    uuid conversation_id FK
    uuid sender_id FK
    uuid client_message_id UK "dedupes retries"
    string kind "text or voice"
    text body "null for voice"
    string audio_key "bucket key, voice only"
    int audio_seconds "voice only"
    timestamptz read_at
  }
```

### Testing and reviews

```mermaid
erDiagram
  BOOKING ||--o| TEST_ATTEMPT : "for a test booking"
  TEST_INSTRUMENT ||--o{ TEST_ATTEMPT : "taken as"
  TEST_ATTEMPT ||--o{ TEST_ANSWER : contains
  TEST_ATTEMPT ||--o| CERTIFICATE : produces
  BOOKING ||--o| REVIEW : "rated in"
  PRACTITIONER_PROFILE ||--o{ REVIEW : receives

  BOOKING {
    uuid id PK
  }
  PRACTITIONER_PROFILE {
    uuid id PK
  }
  TEST_INSTRUMENT {
    uuid id PK
    string name "e.g. PHQ-9"
    int version
    jsonb definition "questions and scoring"
  }
  TEST_ATTEMPT {
    uuid id PK
    uuid booking_id FK
    uuid instrument_id FK
    string status "open, submitted, completed, expired"
    int score "psychologist only"
  }
  TEST_ANSWER {
    uuid id PK
    uuid attempt_id FK
    string question_id
    int value
  }
  CERTIFICATE {
    uuid id PK
    uuid attempt_id FK
    string certificate_code UK
    string object_key "storage bucket key"
  }
  REVIEW {
    uuid id PK
    uuid booking_id FK "one review per booking"
    uuid practitioner_id FK
    int rating "1 to 5"
    text body
    string status "published, text_hidden, removed_fraud"
  }
```

### AI recommendations

```mermaid
erDiagram
  PRACTITIONER_PROFILE ||--o| PRACTITIONER_EMBEDDING : "described by"
  CLIENT_PROFILE ||--o{ RECOMMENDATION_LOG : receives

  PRACTITIONER_PROFILE {
    uuid id PK
  }
  CLIENT_PROFILE {
    uuid id PK
  }
  PRACTITIONER_EMBEDDING {
    uuid practitioner_id PK, FK
    vector embedding "768 dimensions, HNSW cosine index"
    string model_version
  }
  RECOMMENDATION_LOG {
    uuid id PK
    uuid client_id FK
    jsonb needs "fixed list only, no raw description"
    jsonb practitioner_ids
    string model_version
    string prompt_version
  }
```

### Payouts

```mermaid
erDiagram
  BOOKING ||--o| EARNING : "creates"
  PRACTITIONER_PROFILE ||--o{ EARNING : earns
  PRACTITIONER_PROFILE ||--o{ PAYOUT : receives
  PAYOUT ||--o{ EARNING : "pays out"

  BOOKING {
    uuid id PK
  }
  PRACTITIONER_PROFILE {
    uuid id PK
  }
  EARNING {
    uuid id PK
    uuid booking_id FK "one earning per paid booking"
    uuid practitioner_id FK
    uuid payout_id FK "set when paid out"
    int amount_kobo "price minus commission; negative for owed amounts"
    string stage "upcoming, in_refund_window, available, paid_out, reversed"
    timestamptz available_at "session end plus refund window"
  }
  PAYOUT {
    uuid id PK
    uuid practitioner_id FK
    int amount_kobo
    string status "requested, processing, paid, failed"
    string trigger "withdraw or auto"
    string provider_ref UK
  }
  PAYOUT_SETTINGS {
    int refund_window_days "admin set, 1 to 7, proposed 3"
    int min_payout_kobo "admin set, proposed 500000"
  }
```

`AUDIT_LOG` and `NOTIFICATION` link to `USER` and to almost everything else, so they aren't drawn; they're in the table below.

### Canonical target schema

This catalogue completes the ER summaries and covers the in-scope product features in [03-requirements.md](03-requirements.md). It is a design target, not a migration or a claim that every feature is implemented. The existing M1 Drizzle schema is in [database.schema.ts](../backend/src/database/database.schema.ts); it currently uses text IDs and includes session/auth-token tables. Before adding product tables, reconcile that implementation with this target: application-owned IDs should be UUIDs ([NFR-7](03-requirements.md#nfr-7)), Firebase remains the identity provider, and Wellora must not store passwords, Firebase bearer tokens, or Firebase refresh tokens.

#### Shared rules

- Every application-owned primary key is `uuid`; use `gen_random_uuid()` or the application UUID generator. External provider identifiers and fixed codes remain `text`.
- Every table has `created_at timestamptz NOT NULL DEFAULT now()`. Mutable tables also have `updated_at timestamptz NOT NULL DEFAULT now()`. Append-only event and ledger tables do not have `updated_at`.
- State values are `text` constrained by `CHECK` constraints rather than PostgreSQL enums, so states can be expanded with backward-compatible migrations.
- Foreign keys use `ON DELETE CASCADE` only for private dependent data that must be erased with its owner; financial rows use nullable user references with `ON DELETE SET NULL`; historical policy, payment, and audit records are retained as required. No financial or audit row should cascade-delete because a user is removed.
- All amounts are integer kobo in NGN unless explicitly described as a signed ledger amount. Payment and payout rows store `currency char(3) NOT NULL DEFAULT 'NGN'`; never store formatted currency.
- Store absolute times as `timestamptz`. Weekly availability stores local `time` plus an IANA `timezone` so daylight-saving/timezone rules can be applied correctly.
- Do not persist generated availability slots; compute them from rules, exceptions, and active bookings. Admin MFA is enforced by Firebase project configuration, not by storing a second-factor secret in PostgreSQL.
- `jsonb` is reserved for versioned, validated snapshots or fixed-schema values; it must not become an unbounded store for profile, health, chat, or provider payloads.
- Store only provider references and the minimum operational metadata. Do not store card numbers, CVV, Daily meeting tokens, raw Paystack webhook bodies, raw AI descriptions, test content in logs, or message content in notifications.

Backend implementation note: the logical `app_user` entity maps to the existing physical `user` table. To preserve current authentication data, the Drizzle schema retains legacy `name`, `email_verified`, `age_confirmed`, `password_hash`, and `deletion_requested_at` columns, plus the unused `session` and `auth_token` tables; Firebase authentication does not use the password/session/token tables. The migration converts existing text IDs to UUIDs only after checking UUID format, duplicate case-insensitive emails, and dangling user references. Review that preflight against a backup before applying the migration.

#### Identity, profiles, and discovery

| Table | Domain columns (shared timestamps above are implicit) |
| :---- | :---- |
| `app_user` | `id uuid PK`; `firebase_uid text NOT NULL UK`; `email text NOT NULL`; `display_name text NOT NULL`; `role text NOT NULL CHECK (role IN ('client','practitioner','admin'))`; `status text NOT NULL CHECK (status IN ('active','deletion_pending','suspended'))`; `preferred_language text NOT NULL`; `age_confirmed_at timestamptz NOT NULL`; `terms_version text NOT NULL`; `terms_accepted_at timestamptz NOT NULL`. Use unique indexes on `firebase_uid` and `lower(email)`. |
| `client_profile` | `id uuid PK`; `user_id uuid NOT NULL FK app_user(id) ON DELETE CASCADE UK`; `contact_phone text`; `timezone text NOT NULL DEFAULT 'Africa/Lagos'`. Email and display name are owned by `app_user`. |
| `client_preference` | `client_id uuid PK FK client_profile(id) ON DELETE CASCADE`; `need_codes text[] NOT NULL DEFAULT '{}'`; `language_codes text[] NOT NULL DEFAULT '{}'`; `session_formats text[] NOT NULL DEFAULT '{}'`; `preferred_weekdays smallint[] NOT NULL DEFAULT '{}'`; `budget_min_kobo bigint`; `budget_max_kobo bigint`. Check weekday values are 0–6 and budgets are non-negative with minimum not greater than maximum. Codes must come from the published allowlists; do not persist free-form health descriptions. |
| `client_preference_service` | `client_id uuid FK client_profile(id) ON DELETE CASCADE`; `service_id uuid FK service(id) ON DELETE RESTRICT`; composite `PK (client_id, service_id)`. |
| `notification_preference` | `id uuid PK`; `user_id uuid NOT NULL FK app_user(id) ON DELETE CASCADE`; `notification_type text NOT NULL`; `channel text NOT NULL CHECK (channel IN ('email','in_app'))`; `enabled boolean NOT NULL`; `UNIQUE (user_id, notification_type, channel)`. Required service/security notices are not disabled by optional marketing preferences. |
| `practitioner_profile` | `id uuid PK`; `user_id uuid NOT NULL FK app_user(id) ON DELETE CASCADE UK`; `profession text NOT NULL`; `bio text`; `status text NOT NULL CHECK (status IN ('invited','pending','approved','suspended','expired','rejected'))`; `licence_number text`; `licence_expires_on date`; `timezone text NOT NULL DEFAULT 'Africa/Lagos'`; `approved_at timestamptz`; `next_review_on date`. Credential fields are admin-managed. |
| `practitioner_language` | `practitioner_id uuid FK practitioner_profile(id) ON DELETE CASCADE`; `language_code text`; composite `PK (practitioner_id, language_code)`. Codes are from the fixed language list. |
| `specialty` | `id uuid PK`; `code text NOT NULL UK`; `name text NOT NULL`; `active boolean NOT NULL DEFAULT true`. |
| `practitioner_specialty` | `practitioner_id uuid FK practitioner_profile(id) ON DELETE CASCADE`; `specialty_id uuid FK specialty(id) ON DELETE RESTRICT`; composite `PK (practitioner_id, specialty_id)`. |
| `service` | `id uuid PK`; `code text NOT NULL UK`; `name text NOT NULL`; `service_type text NOT NULL CHECK (service_type IN ('psychology','occupational_therapy','online_test'))`; `active boolean NOT NULL DEFAULT true`. |
| `practitioner_service` | `id uuid PK`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT`; `service_id uuid NOT NULL FK service(id) ON DELETE RESTRICT`; `test_instrument_version_id uuid FK test_instrument_version(id) ON DELETE RESTRICT`; `fee_kobo bigint NOT NULL CHECK (fee_kobo > 0)`; `duration_minutes smallint NOT NULL CHECK (duration_minutes > 0)`; `active boolean NOT NULL DEFAULT true`; `UNIQUE (practitioner_id, service_id)`. For online-test services, require an approved instrument version. |
| `service_pricing_policy` | `id uuid PK`; `service_id uuid NOT NULL FK service(id) ON DELETE RESTRICT`; `minimum_fee_kobo bigint NOT NULL CHECK (minimum_fee_kobo > 0)`; `maximum_fee_kobo bigint NOT NULL CHECK (maximum_fee_kobo >= minimum_fee_kobo)`; `commission_rate_bps smallint NOT NULL CHECK (commission_rate_bps BETWEEN 0 AND 10000)`; `effective_from timestamptz NOT NULL`; `effective_until timestamptz`; `updated_by uuid NOT NULL FK app_user(id) ON DELETE RESTRICT`; `UNIQUE (service_id, effective_from)`. Enforce non-overlapping effective ranges transactionally and audit each change. |
| `practitioner_invitation` | `id uuid PK`; `email text NOT NULL`; `token_hash text NOT NULL UK`; `invited_by uuid NOT NULL FK app_user(id) ON DELETE RESTRICT`; `expires_at timestamptz NOT NULL`; `accepted_at timestamptz`; `revoked_at timestamptz`. Invitation tokens are stored hashed and single-use; expiry is seven days. |
| `evidence_document` | `id uuid PK`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT`; `document_type text NOT NULL`; `object_key text NOT NULL UK`; `content_type text NOT NULL`; `size_bytes bigint NOT NULL CHECK (size_bytes BETWEEN 1 AND 10485760)`; `sha256 text NOT NULL`; `uploaded_at timestamptz NOT NULL`; `deleted_at timestamptz`. The object is private and is accessed only through a short-lived URL. |
| `verification_checklist_item` | `id uuid PK`; `profession text NOT NULL`; `checklist_version text NOT NULL`; `item_code text NOT NULL`; `label text NOT NULL`; `required boolean NOT NULL`; `active boolean NOT NULL DEFAULT true`; `UNIQUE (profession, checklist_version, item_code)`. |
| `verification_record` | `id uuid PK`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT`; `reviewer_id uuid NOT NULL FK app_user(id) ON DELETE RESTRICT`; `checklist_version text NOT NULL`; `decision text NOT NULL CHECK (decision IN ('approved','more_evidence_requested','rejected','suspended','reactivated'))`; `reason text NOT NULL`; `licence_expires_on date`; `next_review_on date`; `decided_at timestamptz NOT NULL`. Append one row per review/transition. |
| `verification_record_item` | `id uuid PK`; `verification_record_id uuid NOT NULL FK verification_record(id) ON DELETE CASCADE`; `checklist_item_id uuid NOT NULL FK verification_checklist_item(id) ON DELETE RESTRICT`; `evidence_document_id uuid FK evidence_document(id) ON DELETE SET NULL`; `result text NOT NULL CHECK (result IN ('verified','missing','rejected','not_applicable'))`; `review_note text`; `UNIQUE (verification_record_id, checklist_item_id)`. |
| `practitioner_payout_account` | `id uuid PK`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT UK`; `bank_code text NOT NULL`; `account_number_ciphertext text NOT NULL`; `encryption_key_version text NOT NULL`; `account_name text NOT NULL`; `paystack_recipient_code text NOT NULL`; `verified_at timestamptz NOT NULL`; `payout_hold_until timestamptz`; `updated_by uuid NOT NULL FK app_user(id) ON DELETE RESTRICT`. Encrypt the account number; retain no plaintext copy. |
| `availability_rule` | `id uuid PK`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE CASCADE`; `weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6)`; `start_local time NOT NULL`; `end_local time NOT NULL`; `timezone text NOT NULL`; `effective_from date NOT NULL`; `effective_until date`; `active boolean NOT NULL DEFAULT true`; require `end_local > start_local` and a valid effective-date range. |
| `availability_exception` | `id uuid PK`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE CASCADE`; `kind text NOT NULL CHECK (kind IN ('block','override'))`; `starts_at timestamptz NOT NULL`; `ends_at timestamptz NOT NULL`; `reason text`; `created_by uuid NOT NULL FK app_user(id) ON DELETE RESTRICT`; require `ends_at > starts_at`. |

#### Booking, recurring billing, and finance

| Table | Domain columns (shared timestamps above are implicit) |
| :---- | :---- |
| `booking` | `id uuid PK`; `client_id uuid FK app_user(id) ON DELETE SET NULL`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT`; `practitioner_service_id uuid NOT NULL FK practitioner_service(id) ON DELETE RESTRICT`; `schedule_id uuid FK recurring_schedule(id) ON DELETE SET NULL`; `schedule_period_id uuid FK recurring_schedule_period(id) ON DELETE SET NULL`; `status text NOT NULL CHECK (status IN ('held','awaiting_payment','confirmed','cancelled','completed','no_show','technical_failure','needs_review'))`; `starts_at timestamptz NOT NULL`; `ends_at timestamptz NOT NULL`; `timezone_snapshot text NOT NULL`; `price_kobo bigint NOT NULL CHECK (price_kobo >= 0)`; `currency char(3) NOT NULL DEFAULT 'NGN'`; `hold_expires_at timestamptz`; `confirmed_at timestamptz`; `cancelled_at timestamptz`; `cancel_reason_code text`; require `ends_at > starts_at`. In one transaction, lock the practitioner, reject overlapping active time ranges, and create the hold; never trust a cached slot list. |
| `booking_consent` | `booking_id uuid PK FK booking(id) ON DELETE CASCADE`; `client_id uuid FK app_user(id) ON DELETE SET NULL`; `terms_version text NOT NULL`; `refund_policy_version text NOT NULL`; `consented_at timestamptz NOT NULL`. A booking cannot proceed to payment without this row; retain the consent version/timestamp but remove the user link on account deletion. |
| `booking_event` | `id uuid PK`; `booking_id uuid NOT NULL FK booking(id) ON DELETE RESTRICT`; `actor_id uuid FK app_user(id) ON DELETE SET NULL`; `event_type text NOT NULL`; `from_status text`; `to_status text`; `reason_code text`; `metadata jsonb NOT NULL DEFAULT '{}'`; `occurred_at timestamptz NOT NULL`. Append-only state history; metadata must not contain health, chat, or payment credentials. |
| `recurring_schedule` | `id uuid PK`; `client_id uuid FK app_user(id) ON DELETE SET NULL`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT`; `practitioner_service_id uuid NOT NULL FK practitioner_service(id) ON DELETE RESTRICT`; `payment_method_id uuid FK payment_method(id) ON DELETE SET NULL`; `frequency text NOT NULL CHECK (frequency IN ('weekly','fortnightly'))`; `timezone text NOT NULL`; `price_per_session_kobo bigint NOT NULL CHECK (price_per_session_kobo > 0)`; `status text NOT NULL CHECK (status IN ('active','past_due','paused','frozen','cancelled'))`; `starts_on date NOT NULL`; `ends_on date`; `next_charge_at timestamptz`; `cancelled_at timestamptz`. Price and schedule changes take effect only in a future period. |
| `recurring_schedule_slot` | `schedule_id uuid NOT NULL FK recurring_schedule(id) ON DELETE CASCADE`; `weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6)`; `local_time time NOT NULL`; `PRIMARY KEY (schedule_id, weekday)`. One row per chosen day (FR-19). |
| `recurring_schedule_period` | `id uuid PK`; `schedule_id uuid NOT NULL FK recurring_schedule(id) ON DELETE RESTRICT`; `period_start date NOT NULL`; `period_end date NOT NULL`; `charge_at timestamptz NOT NULL`; `session_count smallint NOT NULL CHECK (session_count > 0)`; `amount_kobo bigint NOT NULL CHECK (amount_kobo > 0)`; `status text NOT NULL CHECK (status IN ('scheduled','notified','pending','paid','past_due','cancelled'))`; `notice_sent_at timestamptz`; `paid_at timestamptz`; `attempt_count smallint NOT NULL DEFAULT 0 CHECK (attempt_count BETWEEN 0 AND 3)`; `UNIQUE (schedule_id, period_start)`; require `period_end > period_start`. Sessions remain reserved but not joinable until paid. |
| `recurring_schedule_event` | `id uuid PK`; `schedule_id uuid NOT NULL FK recurring_schedule(id) ON DELETE RESTRICT`; `actor_id uuid FK app_user(id) ON DELETE SET NULL`; `event_type text NOT NULL`; `from_status text`; `to_status text`; `effective_period_start date`; `reason_code text`; `created_at timestamptz NOT NULL`. Append schedule pause, resume, change, freeze, and cancellation events. |
| `payment_method` | `id uuid PK`; `user_id uuid NOT NULL FK app_user(id) ON DELETE CASCADE`; `provider text NOT NULL CHECK (provider = 'paystack')`; `authorization_ciphertext text NOT NULL`; `encryption_key_version text NOT NULL`; `last4 char(4)`; `expiry_month smallint`; `expiry_year smallint`; `status text NOT NULL CHECK (status IN ('active','revoked','expired'))`; `revoked_at timestamptz`. Encrypt the reusable authorization; never store PAN or CVV. |
| `payment` | `id uuid PK`; `client_id uuid FK app_user(id) ON DELETE SET NULL`; `schedule_period_id uuid FK recurring_schedule_period(id) ON DELETE RESTRICT`; `kind text NOT NULL CHECK (kind IN ('single_booking','recurring_period','past_due_period'))`; `provider text NOT NULL CHECK (provider = 'paystack')`; `provider_reference text UK`; `amount_kobo bigint NOT NULL CHECK (amount_kobo > 0)`; `currency char(3) NOT NULL DEFAULT 'NGN'`; `status text NOT NULL CHECK (status IN ('pending','succeeded','failed','partially_refunded','refunded'))`; `idempotency_key text NOT NULL UK`; `verified_at timestamptz`; `succeeded_at timestamptz`; `failed_at timestamptz`. Require `schedule_period_id IS NULL` for `single_booking` and non-null for recurring kinds; add a partial unique index on non-null `schedule_period_id`. A single-booking payment has a booking allocation; a recurring payment is linked to its period. |
| `payment_allocation` | `id uuid PK`; `payment_id uuid NOT NULL FK payment(id) ON DELETE RESTRICT`; `booking_id uuid NOT NULL FK booking(id) ON DELETE RESTRICT UK`; `amount_kobo bigint NOT NULL CHECK (amount_kobo > 0)`; `commission_kobo bigint NOT NULL CHECK (commission_kobo >= 0)`; `practitioner_share_kobo bigint NOT NULL CHECK (practitioner_share_kobo >= 0)`; require `amount_kobo = commission_kobo + practitioner_share_kobo`. Allocations reconcile one recurring-period payment across its bookings. |
| `payment_attempt` | `id uuid PK`; `payment_id uuid NOT NULL FK payment(id) ON DELETE RESTRICT`; `attempt_number smallint NOT NULL CHECK (attempt_number > 0)`; `idempotency_key text NOT NULL UK`; `provider_reference text`; `status text NOT NULL CHECK (status IN ('pending','succeeded','failed'))`; `decline_code text`; `retryable boolean`; `attempted_at timestamptz NOT NULL`; `UNIQUE (payment_id, attempt_number)`. Do not retain raw provider responses. |
| `payment_event` | `id uuid PK`; `payment_id uuid NOT NULL FK payment(id) ON DELETE RESTRICT`; `event_type text NOT NULL`; `from_status text`; `to_status text`; `provider_reference text`; `source text NOT NULL CHECK (source IN ('api','webhook','reconciliation','admin'))`; `created_at timestamptz NOT NULL`. Append every payment state transition. |
| `refund_request` | `id uuid PK`; `payment_id uuid NOT NULL FK payment(id) ON DELETE RESTRICT`; `booking_id uuid FK booking(id) ON DELETE SET NULL`; `requested_by uuid FK app_user(id) ON DELETE SET NULL`; `reason_code text NOT NULL`; `reason_text text`; `status text NOT NULL CHECK (status IN ('requested','approved','declined','processed','failed'))`; `decided_by uuid FK app_user(id) ON DELETE SET NULL`; `decision_reason text`; `requested_at timestamptz NOT NULL`; `decided_at timestamptz`. Restrict access to reason text and erase it on account deletion. |
| `refund` | `id uuid PK`; `refund_request_id uuid NOT NULL FK refund_request(id) ON DELETE RESTRICT`; `payment_id uuid NOT NULL FK payment(id) ON DELETE RESTRICT`; `amount_kobo bigint NOT NULL CHECK (amount_kobo > 0)`; `provider_reference text UK`; `idempotency_key text NOT NULL UK`; `status text NOT NULL CHECK (status IN ('pending','processed','failed'))`; `processed_at timestamptz`; `failure_code text`. |
| `refund_event` | `id uuid PK`; `refund_id uuid NOT NULL FK refund(id) ON DELETE RESTRICT`; `event_type text NOT NULL`; `from_status text`; `to_status text`; `provider_reference text`; `source text NOT NULL CHECK (source IN ('api','webhook','reconciliation','admin'))`; `created_at timestamptz NOT NULL`. Append every refund state transition. |
| `webhook_event` | `id uuid PK`; `provider text NOT NULL`; `provider_event_id text NOT NULL`; `event_type text NOT NULL`; `provider_reference text`; `payload_sha256 text NOT NULL`; `received_at timestamptz NOT NULL`; `processed_at timestamptz`; `status text NOT NULL CHECK (status IN ('received','processing','processed','failed'))`; `failure_code text`; `UNIQUE (provider, provider_event_id)`. Store the hash and minimum verified metadata, not raw request payloads. |
| `idempotency_record` | `id uuid PK`; `scope text NOT NULL`; `actor_hash text NOT NULL`; `idempotency_key text NOT NULL`; `request_sha256 text NOT NULL`; `response_status smallint`; `response_payload jsonb`; `expires_at timestamptz NOT NULL`; `UNIQUE (scope, actor_hash, idempotency_key)`. Hash actor identity so expired/retained keys do not preserve an account identifier. Only use for endpoints whose saved response contains no sensitive content. |
| `reconciliation_run` | `id uuid PK`; `provider text NOT NULL`; `business_date date NOT NULL`; `run_number integer NOT NULL CHECK (run_number > 0)`; `status text NOT NULL CHECK (status IN ('running','completed','mismatch','failed'))`; `started_at timestamptz NOT NULL`; `completed_at timestamptz`; `UNIQUE (provider, business_date, run_number)`. |
| `reconciliation_item` | `id uuid PK`; `run_id uuid NOT NULL FK reconciliation_run(id) ON DELETE CASCADE`; `payment_id uuid FK payment(id) ON DELETE SET NULL`; `payout_id uuid FK payout(id) ON DELETE SET NULL`; `provider_reference text`; `internal_amount_kobo bigint`; `provider_amount_kobo bigint`; `result text NOT NULL CHECK (result IN ('matched','missing_internal','missing_provider','amount_mismatch','status_mismatch'))`; `resolved_at timestamptz`; `resolution_note text`; `UNIQUE (run_id, provider_reference)`; require that `payment_id` and `payout_id` are not both set; both may be null for an unmatched provider transaction. |

#### Sessions, chat, testing, and reviews

| Table | Domain columns (shared timestamps above are implicit) |
| :---- | :---- |
| `video_room` | `id uuid PK`; `booking_id uuid NOT NULL FK booking(id) ON DELETE RESTRICT UK`; `provider text NOT NULL CHECK (provider = 'daily')`; `provider_room_name text NOT NULL UK`; `status text NOT NULL CHECK (status IN ('pending','ready','failed','expired'))`; `created_at timestamptz`; `expires_at timestamptz`; `failure_code text`. Room creation must disable recording; meeting tokens are never persisted. |
| `attendance_event` | `id uuid PK`; `room_id uuid NOT NULL FK video_room(id) ON DELETE RESTRICT`; `provider_event_id text NOT NULL UK`; `participant_role text NOT NULL CHECK (participant_role IN ('client','practitioner'))`; `event_type text NOT NULL CHECK (event_type IN ('joined','left'))`; `occurred_at timestamptz NOT NULL`. |
| `session_outcome` | `booking_id uuid PK FK booking(id) ON DELETE RESTRICT`; `outcome text NOT NULL CHECK (outcome IN ('completed','client_no_show','practitioner_no_show','technical_failure','needs_review'))`; `decided_by text NOT NULL CHECK (decided_by IN ('system','admin'))`; `reviewed_by uuid FK app_user(id) ON DELETE SET NULL`; `reason_code text`; `decided_at timestamptz NOT NULL`; `resolved_at timestamptz`. |
| `conversation` | `id uuid PK`; `client_id uuid NOT NULL FK app_user(id) ON DELETE CASCADE`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT`; `UNIQUE (client_id, practitioner_id)`. |
| `conversation_booking` | `conversation_id uuid FK conversation(id) ON DELETE CASCADE`; `booking_id uuid FK booking(id) ON DELETE RESTRICT`; composite `PK (conversation_id, booking_id)`. Create a conversation only when a qualifying booking exists between its participants. |
| `message` | `id uuid PK`; `conversation_id uuid NOT NULL FK conversation(id) ON DELETE CASCADE`; `sender_id uuid FK app_user(id) ON DELETE SET NULL`; `client_message_id uuid NOT NULL`; `body text NOT NULL`; `read_at timestamptz`; `UNIQUE (sender_id, client_message_id)` for non-null senders. Message body is highly sensitive, never logged, and is deleted with the client account. |
| `message_report` | `id uuid PK`; `message_id uuid NOT NULL FK message(id) ON DELETE CASCADE`; `reported_by uuid FK app_user(id) ON DELETE SET NULL`; `reason_code text NOT NULL`; `status text NOT NULL CHECK (status IN ('open','reviewed','actioned','dismissed'))`; `reviewed_by uuid FK app_user(id) ON DELETE SET NULL`; `resolution_note text`; `resolved_at timestamptz`. Admin access to message content is granted only through an open report and is audited. |
| `test_instrument` | `id uuid PK`; `code text NOT NULL UK`; `name text NOT NULL`; `active_version_id uuid FK test_instrument_version(id) ON DELETE RESTRICT`; `status text NOT NULL CHECK (status IN ('draft','active','retired'))`. |
| `test_instrument_version` | `id uuid PK`; `instrument_id uuid NOT NULL FK test_instrument(id) ON DELETE RESTRICT`; `version integer NOT NULL CHECK (version > 0)`; `purpose text NOT NULL`; `preparation text`; `definition jsonb NOT NULL`; `scoring_version text NOT NULL`; `published_at timestamptz`; `UNIQUE (instrument_id, version)`. Published definitions are immutable; the fee is set by the practitioner service. Create the instrument-to-active-version FK after both tables exist. |
| `practitioner_test_approval` | `practitioner_id uuid FK practitioner_profile(id) ON DELETE RESTRICT`; `instrument_id uuid FK test_instrument(id) ON DELETE RESTRICT`; `approved_by uuid NOT NULL FK app_user(id) ON DELETE RESTRICT`; `approved_at timestamptz NOT NULL`; `revoked_at timestamptz`; composite `PK (practitioner_id, instrument_id)`. |
| `test_attempt` | `id uuid PK`; `booking_id uuid NOT NULL FK booking(id) ON DELETE CASCADE UK`; `instrument_version_id uuid NOT NULL FK test_instrument_version(id) ON DELETE RESTRICT`; `client_id uuid NOT NULL FK app_user(id) ON DELETE CASCADE`; `status text NOT NULL CHECK (status IN ('open','submitted','completed','expired'))`; `score jsonb`; `opened_at timestamptz NOT NULL`; `submitted_at timestamptz`; `completed_at timestamptz`; `scored_at timestamptz`. Score data is returned only to the assigned practitioner, never to the client API. |
| `test_consent` | `attempt_id uuid PK FK test_attempt(id) ON DELETE CASCADE`; `client_id uuid FK app_user(id) ON DELETE SET NULL`; `consent_version text NOT NULL`; `consented_at timestamptz NOT NULL`. |
| `test_answer` | `id uuid PK`; `attempt_id uuid NOT NULL FK test_attempt(id) ON DELETE CASCADE`; `question_code text NOT NULL`; `answer_value jsonb NOT NULL`; `saved_at timestamptz NOT NULL`; `UNIQUE (attempt_id, question_code)`. Answers are private health data and are deleted with the account. |
| `certificate` | `id uuid PK`; `attempt_id uuid NOT NULL FK test_attempt(id) ON DELETE CASCADE UK`; `certificate_code text NOT NULL UK`; `object_key text NOT NULL UK`; `issued_at timestamptz NOT NULL`; `revoked_at timestamptz`. Certificate content excludes test name, answers, and scores. |
| `review` | `id uuid PK`; `booking_id uuid NOT NULL FK booking(id) ON DELETE RESTRICT UK`; `client_id uuid FK app_user(id) ON DELETE SET NULL`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT`; `rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5)`; `body text CHECK (body IS NULL OR char_length(body) <= 1000)`; `status text NOT NULL CHECK (status IN ('published','text_hidden','removed_fraud'))`; `submitted_at timestamptz NOT NULL`; `edited_until timestamptz NOT NULL`; `text_deleted_at timestamptz`. Display is anonymous; on account deletion erase review text and the client link but preserve rating unless fraud is confirmed. |
| `review_report` | `id uuid PK`; `review_id uuid NOT NULL FK review(id) ON DELETE CASCADE`; `reported_by uuid FK app_user(id) ON DELETE SET NULL`; `reason_code text NOT NULL`; `status text NOT NULL CHECK (status IN ('open','reviewed','actioned','dismissed'))`; `UNIQUE (review_id, reported_by)`. |
| `review_moderation_event` | `id uuid PK`; `review_id uuid NOT NULL FK review(id) ON DELETE RESTRICT`; `admin_id uuid NOT NULL FK app_user(id) ON DELETE RESTRICT`; `action text NOT NULL CHECK (action IN ('hide_text','restore_text','confirm_fraud'))`; `reason text NOT NULL`; `created_at timestamptz NOT NULL`. Append-only; every score removal requires a confirmed-fraud action. |

#### AI recommendations

| Table | Domain columns (shared timestamps above are implicit) |
| :---- | :---- |
| `ai_consent` | `id uuid PK`; `client_id uuid NOT NULL FK app_user(id) ON DELETE CASCADE`; `consent_version text NOT NULL`; `status text NOT NULL CHECK (status IN ('granted','withdrawn'))`; `changed_at timestamptz NOT NULL`; index by `(client_id, changed_at DESC)`. |
| `practitioner_embedding` | `practitioner_id uuid PK FK practitioner_profile(id) ON DELETE CASCADE`; `embedding vector(768) NOT NULL`; `model_version text NOT NULL`; `source_profile_updated_at timestamptz NOT NULL`; `embedded_at timestamptz NOT NULL`. Index with HNSW cosine distance; embed only approved, public profile fields. |
| `recommendation_run` | `id uuid PK`; `client_id uuid FK app_user(id) ON DELETE CASCADE`; `needs jsonb NOT NULL`; `model_version text NOT NULL`; `prompt_version text NOT NULL`; `ranking_version text NOT NULL`. Store only validated fixed-list needs; never store the raw description or neutral summary; delete the run with the client account. |
| `recommendation_candidate` | `run_id uuid FK recommendation_run(id) ON DELETE CASCADE`; `practitioner_id uuid FK practitioner_profile(id) ON DELETE RESTRICT`; `rank smallint NOT NULL CHECK (rank BETWEEN 1 AND 5)`; `score_components jsonb NOT NULL`; `reason_codes text[] NOT NULL`; composite `PK (run_id, practitioner_id)`; `UNIQUE (run_id, rank)`. Reasons reference profile facts, not inferred health details. |
| `recommendation_report` | `id uuid PK`; `run_id uuid NOT NULL FK recommendation_run(id) ON DELETE CASCADE`; `client_id uuid FK app_user(id) ON DELETE SET NULL`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT`; `reason_code text NOT NULL`; `status text NOT NULL CHECK (status IN ('open','reviewed','resolved'))`; `reviewed_by uuid FK app_user(id) ON DELETE SET NULL`; `created_at timestamptz NOT NULL`; `resolved_at timestamptz`. |
| `ai_runtime_setting` | `id smallint PK CHECK (id = 1)`; `recommendations_enabled boolean NOT NULL`; `daily_user_limit integer NOT NULL CHECK (daily_user_limit > 0)`; `monthly_budget_kobo bigint NOT NULL CHECK (monthly_budget_kobo > 0)`; `updated_by uuid FK app_user(id) ON DELETE SET NULL`; `updated_at timestamptz NOT NULL`. Every change is audited. |
| `ai_usage_daily` | `client_id uuid FK app_user(id) ON DELETE CASCADE`; `usage_date date`; `request_count integer NOT NULL DEFAULT 0`; `estimated_cost_kobo bigint NOT NULL DEFAULT 0`; composite `PK (client_id, usage_date)`. Contains counters only, never prompts or response content. |

#### Practitioner earnings and payouts

| Table | Domain columns (shared timestamps above are implicit) |
| :---- | :---- |
| `payout_policy` | `id uuid PK`; `refund_window_days smallint NOT NULL CHECK (refund_window_days BETWEEN 1 AND 7)`; `minimum_payout_kobo bigint NOT NULL CHECK (minimum_payout_kobo > 0)`; `daily_payout_cap_kobo bigint NOT NULL CHECK (daily_payout_cap_kobo > 0)`; `effective_from timestamptz NOT NULL`; `effective_until timestamptz`; `created_by uuid NOT NULL FK app_user(id) ON DELETE RESTRICT`; `UNIQUE (effective_from)`; require `effective_until IS NULL OR effective_until > effective_from`, with non-overlapping policy ranges enforced transactionally. New values apply only to sessions completed after `effective_from`. |
| `payout_preference` | `practitioner_id uuid PK FK practitioner_profile(id) ON DELETE RESTRICT`; `auto_payout_enabled boolean NOT NULL DEFAULT false`; `weekday smallint CHECK (weekday BETWEEN 0 AND 6)`; `updated_at timestamptz NOT NULL`. |
| `earning_ledger_entry` | `id uuid PK`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT`; `booking_id uuid FK booking(id) ON DELETE RESTRICT`; `refund_id uuid FK refund(id) ON DELETE RESTRICT`; `entry_type text NOT NULL CHECK (entry_type IN ('session_share','refund_reversal','post_payout_debt','debt_repayment','correction'))`; `amount_kobo bigint NOT NULL CHECK (amount_kobo <> 0)`; `refund_window_days smallint CHECK (refund_window_days BETWEEN 1 AND 7)`; `available_at timestamptz`; add a partial unique index on `booking_id` where `entry_type = 'session_share'`. Amount/source fields are immutable; corrections use compensating entries. |
| `earning_stage` | `earning_entry_id uuid PK FK earning_ledger_entry(id) ON DELETE RESTRICT`; `stage text NOT NULL CHECK (stage IN ('upcoming','in_refund_window','available','paid_out','reversed','owed'))`; `updated_at timestamptz NOT NULL`; one current stage per entry. |
| `earning_stage_event` | `id uuid PK`; `earning_entry_id uuid NOT NULL FK earning_ledger_entry(id) ON DELETE RESTRICT`; `from_stage text`; `to_stage text NOT NULL`; `reason_code text NOT NULL`; `created_at timestamptz NOT NULL`. Append-only history for each stage transition. |
| `payout` | `id uuid PK`; `practitioner_id uuid NOT NULL FK practitioner_profile(id) ON DELETE RESTRICT`; `amount_kobo bigint NOT NULL CHECK (amount_kobo > 0)`; `currency char(3) NOT NULL DEFAULT 'NGN'`; `status text NOT NULL CHECK (status IN ('requested','processing','paid','failed'))`; `trigger text NOT NULL CHECK (trigger IN ('manual','weekly_auto'))`; `provider_transfer_reference text UK`; `idempotency_key text NOT NULL UK`; `requested_at timestamptz NOT NULL`; `completed_at timestamptz`; `failure_code text`. Enforce one in-progress payout per practitioner and the daily policy cap transactionally. |
| `payout_event` | `id uuid PK`; `payout_id uuid NOT NULL FK payout(id) ON DELETE RESTRICT`; `event_type text NOT NULL`; `from_status text`; `to_status text`; `provider_reference text`; `reason_code text`; `created_at timestamptz NOT NULL`. Append every payout transition and deduplicate provider events through `webhook_event`. |
| `payout_allocation` | `payout_id uuid FK payout(id) ON DELETE RESTRICT`; `earning_entry_id uuid FK earning_ledger_entry(id) ON DELETE RESTRICT`; `amount_kobo bigint NOT NULL CHECK (amount_kobo <> 0)`; composite `PK (payout_id, earning_entry_id)`. Positive rows pay available earnings; negative rows deduct practitioner debt. Allocation totals must equal the payout amount; release or failure is idempotent. |

#### Notifications, audit, background work, and deletion

| Table | Domain columns (shared timestamps above are implicit) |
| :---- | :---- |
| `notification` | `id uuid PK`; `user_id uuid NOT NULL FK app_user(id) ON DELETE CASCADE`; `type text NOT NULL CHECK (type IN ('account_update','verification_update','booking_update','booking_reminder','payment_update','refund_update','recurring_payment_failed','new_message','licence_expiry','test_completion','review_prompt'))`; `resource_type text`; `resource_id text`; `template_key text NOT NULL`; `read_at timestamptz`. Do not store rendered message content or message/health details. |
| `notification_delivery` | `id uuid PK`; `notification_id uuid FK notification(id) ON DELETE CASCADE`; `invitation_id uuid FK practitioner_invitation(id) ON DELETE CASCADE`; `user_id uuid FK app_user(id) ON DELETE CASCADE`; `channel text NOT NULL CHECK (channel IN ('email','in_app'))`; `template_key text NOT NULL`; `provider text NOT NULL`; `provider_message_id text`; `status text NOT NULL CHECK (status IN ('queued','sent','failed','suppressed'))`; `attempt_count smallint NOT NULL DEFAULT 0`; `next_attempt_at timestamptz`; `sent_at timestamptz`; `failure_code text`; `UNIQUE (notification_id, channel)`; require exactly one of `notification_id` or `invitation_id`; for a notification delivery, require `user_id` and require `notification.user_id = user_id`; for an invitation delivery, require `channel = 'email'`. No recipient address or rendered body is retained. |
| `audit_log` | `id uuid PK`; `actor_user_id uuid FK app_user(id) ON DELETE SET NULL`; `actor_role text NOT NULL`; `action text NOT NULL`; `resource_type text NOT NULL`; `resource_id text`; `request_id text`; `metadata jsonb NOT NULL DEFAULT '{}'`; `created_at timestamptz NOT NULL`. Database permissions/triggers prevent update and delete; metadata is an allowlist and contains no sensitive content. |
| `outbox_event` | `id uuid PK`; `event_type text NOT NULL`; `aggregate_type text NOT NULL`; `aggregate_id uuid NOT NULL`; `dedupe_key text NOT NULL UK`; `payload jsonb NOT NULL`; `status text NOT NULL CHECK (status IN ('pending','published','failed'))`; `attempt_count integer NOT NULL DEFAULT 0`; `available_at timestamptz NOT NULL DEFAULT now()`; `published_at timestamptz`; `last_error_code text`. Insert in the same transaction as the business change; payload contains IDs and non-sensitive job parameters only. |
| `account_deletion_request` | `id uuid PK`; `user_id uuid FK app_user(id) ON DELETE SET NULL`; `firebase_uid text`; `status text NOT NULL CHECK (status IN ('pending','processing','blocked','completed','failed'))`; `attempts integer NOT NULL DEFAULT 0`; `requested_at timestamptz NOT NULL`; `locked_until timestamptz`; `next_attempt_at timestamptz NOT NULL`; `processed_at timestamptz`; `failure_code text`. Retain only operational state; clear Firebase UID when deletion completes. |
| `account_deletion_blocker` | `id uuid PK`; `user_id uuid NOT NULL FK app_user(id) ON DELETE CASCADE`; `resource_type text NOT NULL CHECK (resource_type IN ('booking','schedule'))`; `resource_id uuid NOT NULL`; `created_at timestamptz NOT NULL`; `UNIQUE (user_id, resource_type, resource_id)`. Feature services register and clear blockers within their resource transaction. |

**Required indexes and transactional invariants:** add indexes to every foreign key used for joins/deletion, status plus due-time indexes for worker scans, `(user_id, created_at DESC)` for notifications, `(conversation_id, created_at DESC)` for messages, and the domain-specific search indexes for language, service, specialty, availability, and vector similarity. Booking creation serializes on the practitioner and checks overlapping `[starts_at, ends_at)` ranges in Postgres before inserting a hold; overlapping active bookings are never allowed. Payment, refund, payout, and booking state changes are recorded in append-only event tables; provider webhooks are deduplicated and outbox delivery is idempotent. Add partial unique indexes for one in-progress payout per practitioner and one successful payment allocation per booking; implement checks that span multiple rows in the same database transaction.

**Deletion and retention:** delete client profile, preferences, notification settings, AI consent/usage, conversations/messages/reports, test answers/attempts/certificates, and raw review text on confirmed account deletion. Preserve required financial rows by setting user foreign keys to null and removing direct identifiers; keep only the legally required transaction facts. Preserve audit events with a null actor reference. Delete the Firebase identity after the durable request is claimed, and retry safely if either system is temporarily unavailable. Before implementing bookings, schedules, chat, tests, or finance, ensure each table has an explicit cascade, anonymisation, or retention rule.

### Access and retention

| Entity | Who can see it | Kept for |
| :---- | :---- | :---- |
| User, ClientProfile, ClientPreference, NotificationPreference | Self; admins where needed | Delete with account; Firebase identity deleted after durable deletion request |
| PractitionerProfile, VerificationRecord, EvidenceDocument, PractitionerPayoutAccount | Practitioner (own, non-credential fields editable); authorised admins | While active + 6 years (to confirm, [Q-11](06-assumptions-risks-questions.md#q-11)); private evidence objects follow the same approved retention policy |
| Booking, BookingConsent, BookingEvent, RecurringSchedule, SchedulePeriod | Client, assigned practitioner, authorised admins | Anonymise client links on deletion; retain required business/financial history |
| Payment, PaymentAllocation, PaymentAttempt, PaymentEvent, RefundRequest, Refund, RefundEvent, Reconciliation | Admins; client sees own receipts/status | 6 years, anonymised; delete free-text refund reasons on account deletion |
| PaymentMethod | Owner and payment worker | Delete with account or when revoked/expired; retain no PAN/CVV |
| EarningLedger, Payout, PayoutAllocation, PayoutPolicy | Practitioner (own balances/history); authorised admins | 6 years, anonymised as legally required; policy changes remain audited |
| VideoRoom, AttendanceEvent, SessionOutcome | System; authorised admins | 1 year unless a dispute/legal hold requires preservation |
| Conversation, Message (including proposed voice note files), MessageReport | The two participants; admins only for reported messages | Delete chat content and reports with the client account, within 7 days |
| TestAttempt, TestAnswer, TestConsent, Certificate | Client (answers/certificate); assigned psychologist (answers/score); admins via audited access | Delete with client account, within 7 days |
| Review, ReviewReport, ReviewModerationEvent | Public as "Verified client"; admins moderate | Delete review text on account deletion; keep anonymised rating and moderation evidence only as required |
| AI consent, usage, recommendation runs/reports | Client (own consent/results); authorised admins | Delete with client account; no raw description is stored |
| PractitionerEmbedding | System | Replace when public profile changes; delete when profile is removed |
| Notification, NotificationDelivery | Recipient; delivery metadata restricted to operators | 90 days (proposed); no rendered content or message body |
| WebhookEvent, IdempotencyRecord, OutboxEvent | System; authorised operators | Keep only the deduplication/retry window needed; purge completed operational rows under a documented schedule |
| AccountDeletionRequest, AccountDeletionBlocker | System; authorised admins | Request status kept for the documented legal/audit period; blockers removed when resolved |
| AuditLog | Admins, append-only | 2 years; actor reference is nulled on user deletion |

## API and integration contracts

**Conventions:** JSON over HTTPS under `/v1`. Authenticated HTTP requests use `Authorization: Bearer <Firebase ID token>`; the API verifies tokens with Firebase Admin. Errors use `{ "error": { "code": "SLOT_TAKEN", "message": "..." } }` with stable codes. All money as integer kobo. All times ISO 8601 UTC. Mutating endpoints that touch money accept an `Idempotency-Key` header; a repeated key returns the first response.

| Area | Main endpoints / events |
| :---- | :---- |
| Discovery | `GET /v1/practitioners?service=&language=&feeMax=&from=` · `GET /v1/practitioners/:id` · `GET /v1/practitioners/:id/slots?from=&to=` |
| Booking | `POST /v1/bookings` (hold slot, returns Paystack checkout URL) · `GET /v1/bookings` · `POST /v1/bookings/:id/cancel` · `POST /v1/bookings/:id/reschedule` · `GET /v1/bookings/:id/join` (returns room URL and personal token inside the window) |
| Recurring | `POST /v1/schedules` · `PATCH /v1/schedules/:id` (pause, resume, change) · `DELETE /v1/schedules/:id` |
| Refunds | `POST /v1/refund-requests` · `GET /v1/refund-requests` · admin `POST /v1/admin/refund-requests/:id/decision` |
| Chat (REST) | `GET /v1/conversations` · `GET /v1/conversations/:id/messages?before=` · proposed voice-note flow: `POST /v1/conversations/:id/voice-uploads` (presigned upload URL) · `GET /v1/messages/:id/audio` (short-lived playback URL) · practitioner `POST /v1/conversations/:id/close` and `/reopen` |
| Chat (Socket.IO) | Client → server: `message:send { conversationId, clientMessageId, body }` or, if voice notes are approved, `{ conversationId, clientMessageId, audioKey, audioSeconds }`; `message:read`. Server → client: `message:new`, `message:ack { clientMessageId, id }`, `conversation:updated`. Socket auth uses a Firebase ID token in the connection auth payload; each socket joins only rooms for its own conversations |
| Testing | `GET /v1/test-attempts/:id` · `PUT /v1/test-attempts/:id/answers/:questionId` · `POST /v1/test-attempts/:id/submit` · psychologist `GET /v1/practitioner/test-attempts/:id` (with score) · `POST /v1/practitioner/test-attempts/:id/complete` · `GET /v1/certificates/:id` |
| Payouts | `GET /v1/practitioner/earnings` · `POST /v1/practitioner/payouts` (Idempotency-Key) · `PUT /v1/practitioner/payout-preferences` (weekly auto-payout) · admin `PUT /v1/admin/payout-settings` · `POST /webhooks/paystack/transfer-approval` (approve only ledger-matched transfers) · transfer success, failure and reversal webhooks |
| Practitioner | `PATCH /v1/practitioner/profile` · `PUT /v1/practitioner/availability` · `POST /v1/practitioner/blocks` · `PUT /v1/practitioner/payout-account` · `GET /v1/practitioner/earnings` |
| Reviews | `POST /v1/bookings/:id/review` · `PATCH /v1/reviews/:id` (within 14 days) · `GET /v1/practitioners/:id/reviews` · `POST /v1/reviews/:id/report` · admin `POST /v1/admin/reviews/:id/moderation` |
| AI recommendations | `POST /v1/ai-consent` · `POST /v1/match` (description in, editable needs and results out; raw text discarded after the request) · `POST /v1/recommendations/:id/report` · admin `PUT /v1/admin/ai-settings` (kill switch) |
| Admin | `POST /v1/admin/invitations` · `GET /v1/admin/practitioners/:id/verification` · `POST /v1/admin/practitioners/:id/decision` · `GET /v1/admin/reconciliation?date=` · `GET /v1/admin/audit-log` |
| Webhooks in | `POST /webhooks/paystack`: verify `x-paystack-signature` (HMAC-SHA512 of raw body with secret key), then re-verify the transaction via Paystack's verify endpoint before acting · `POST /webhooks/daily`: verify Daily's webhook signature; dedupe on event type + session ID |
| Outbound | Paystack: initialize transaction, charge authorization, refund, resolve account number, create transfer recipient, create transfer · Daily: create room (private, recording off, expiry), create meeting token (`exp`, `eject_at_token_exp`), get meeting participants (fallback) · Gmail SMTP: send queued transactional email · Proposed pending approval: Resend email and Termii SMS/one-time codes |

**Job outbox rule:** any job that must not be lost (room creation, outcome check, reminders, monthly charge, refund) is written to an outbox table in the same Postgres transaction as the change that needs it. A relay moves outbox rows into BullMQ and marks them sent; BullMQ job IDs come from the outbox row, so a job pushed twice runs once.

**Webhook processing rule:** store every incoming event (provider, event ID, payload hash) first; process inside a transaction; a unique constraint on the provider event ID makes duplicates no-ops; respond 200 only after storing.

## Unhappy paths

| ID | Scenario | Impact | Intended behaviour | Covered by |
| :---- | :---- | :---- | :---- | :---- |
| <a id="up-1"></a>UP-1 | Payment succeeds but the Paystack webhook never arrives | Client paid, booking not confirmed | Client return page calls verify; reconciliation job re-verifies pending payments every 5 min for 1 h, then flags admin | [M4-T3](05-delivery-plan.md#m4-t3) |
| <a id="up-2"></a>UP-2 | Duplicate or out-of-order webhooks | Double confirmation or wrong status | Store event ID with unique constraint; status transitions only move forward | [M4-T3](05-delivery-plan.md#m4-t3), [M5-T3](05-delivery-plan.md#m5-t3) |
| <a id="up-3"></a>UP-3 | Forged webhook | Free bookings, fake attendance | Signature check; Paystack events re-verified via API before acting | [M4-T3](05-delivery-plan.md#m4-t3), [M5-T3](05-delivery-plan.md#m5-t3) |
| <a id="up-4"></a>UP-4 | Two clients try to book the same slot, or one double-clicks | Double booking | Unique constraint on practitioner + start time for active holds/bookings; idempotency key on booking creation | [M4-T1](05-delivery-plan.md#m4-t1) |
| <a id="up-5"></a>UP-5 | Client abandons checkout | Slot blocked | Hold expires after 10 min | [M4-T1](05-delivery-plan.md#m4-t1) |
| <a id="up-6"></a>UP-6 | Practitioner suspended or licence expires with future bookings | Clients booked with ineligible practitioner | Future bookings cancelled with full refunds, recurring ended, clients notified and offered alternatives | [M2-T4](05-delivery-plan.md#m2-t4), [M2-T5](05-delivery-plan.md#m2-t5) |
| <a id="up-7"></a>UP-7 | Practitioner doesn't show up | Client loses session | Attendance sets practitioner no-show; full refund offered automatically; admin alerted | [M5-T3](05-delivery-plan.md#m5-t3) |
| <a id="up-8"></a>UP-8 | Client doesn't show up | Dispute | Outcome client no-show, no refund per policy; admin can override with reason | [M5-T3](05-delivery-plan.md#m5-t3) |
| <a id="up-9"></a>UP-9 | Daily is down or room creation fails | Session can't happen | Room created at confirmation with retries; if still unavailable at session time, both are told, free rebook or refund offered, admin alerted | [M5-T5](05-delivery-plan.md#m5-t5) |
| <a id="up-10"></a>UP-10 | Connection drops mid-session | Interrupted session | Rejoin from the session page with the same token within the window | [M5-T2](05-delivery-plan.md#m5-t2) |
| <a id="up-11"></a>UP-11 | Monthly charge fails | Unpaid sessions | Notify immediately; at most 2 retries (24 h, 48 h) for fixable declines; sessions not joinable while unpaid; then cancel the period's sessions and pause | [M7-T3](05-delivery-plan.md#m7-t3) |
| <a id="up-12"></a>UP-12 | Saved card expires or authorization isn't reusable | Charges will fail | Warn 7 days before charge date if card expiry is before it; prompt to update card | [M7-T3](05-delivery-plan.md#m7-t3) |
| <a id="up-13"></a>UP-13 | Practitioner changes fee while clients have recurring schedules | Surprise charge | Existing schedules keep their price until the client accepts the new one | [M7-T4](05-delivery-plan.md#m7-t4) |
| <a id="up-14"></a>UP-14 | Refund after the practitioner has been paid out (admin exception outside the window) | Wellora out of pocket | Refunds inside the window reverse the unpaid share; after payout, the amount is recorded as owed and deducted from the next payout ([FR-84](03-requirements.md#fr-84)) | [M13-T2](05-delivery-plan.md#m13-t2) |
| <a id="up-15"></a>UP-15 | Chat message sent while connection is flaky | Lost or duplicate messages | Client-side outbox with client message ID; server dedupes; ack updates status | [M6-T2](05-delivery-plan.md#m6-t2), [M6-T3](05-delivery-plan.md#m6-t3) |
| <a id="up-16"></a>UP-16 | Client discloses risk of harm in chat | Safety | Permanent crisis notice; practitioner follows the escalation protocol; report-to-admin route | [M6-T5](05-delivery-plan.md#m6-t5) |
| <a id="up-17"></a>UP-17 | Retired with [FR-38](03-requirements.md#fr-38): no automatic risk detection in tests | — | — | — |
| <a id="up-18"></a>UP-18 | Test abandoned or connection lost midway | Lost work | Each answer autosaves; resume until window closes | [M8-T3](05-delivery-plan.md#m8-t3) |
| <a id="up-19"></a>UP-19 | Client tries to fetch scores directly from the API | Results seen without interpretation | Client endpoints never return scores; tested | [M8-T4](05-delivery-plan.md#m8-t4) |
| <a id="up-20"></a>UP-20 | User A requests user B's booking, chat or test by ID | Data breach | Ownership check on every resource; automated cross-account tests | [M1-T6](05-delivery-plan.md#m1-t6) |
| <a id="up-21"></a>UP-21 | Brute-force or credential-stuffing sign-in | Account takeover | Rate limits and temporary lockout; admins on 2FA | [M1-T5](05-delivery-plan.md#m1-t5) |
| <a id="up-22"></a>UP-22 | Verification email not received or email mistyped | Can't book | Resend the Firebase verification email; allow the user to change email before verifying | [M1-T5](05-delivery-plan.md#m1-t5) |
| <a id="up-23"></a>UP-23 | Client deletes account with upcoming bookings or an active schedule | Orphaned bookings, unpaid practitioners | Deletion blocked until bookings are cancelled (policy applies) and schedule ended; then cascade delete | [M1-T11](05-delivery-plan.md#m1-t11), [M6-T6](05-delivery-plan.md#m6-t6) |
| <a id="up-24"></a>UP-24 | Client in another timezone; practitioner changes timezone | Wrong-time sessions | UTC storage; times shown in viewer's timezone with label | [M2-T7](05-delivery-plan.md#m2-t7), [M4-T1](05-delivery-plan.md#m4-t1) |
| <a id="up-25"></a>UP-25 | Malicious or oversized evidence upload | Malware, storage abuse | Allow only PDF/JPG/PNG up to 10 MB; private bucket; downloads as attachments via presigned URL | [M2-T2](05-delivery-plan.md#m2-t2) |
| <a id="up-26"></a>UP-26 | Admin suspends or refunds by mistake | Harm to practitioner or money loss | Confirmation with reason; reactivation path; refunds need a second confirmation | [M2-T3](05-delivery-plan.md#m2-t3), [M4-T6](05-delivery-plan.md#m4-t6) |
| <a id="up-27"></a>UP-27 | Bad deploy | Outage | One-click rollback on Railway; migrations are backward compatible (expand, then contract) | [M1-T3](05-delivery-plan.md#m1-t3), [M10-T2](05-delivery-plan.md#m10-t2) |
| <a id="up-28"></a>UP-28 | Database loss or corruption | Data loss | Daily backups, tested restore | [M9-T4](05-delivery-plan.md#m9-t4) |
| <a id="up-29"></a>UP-29 | Gmail SMTP daily attempt cap reached | Missed reminders | Redis-backed email queue with retries; configure the cap below the selected account's quota and log an alert at 80%; move to a transactional provider if needed | [M1-T8](05-delivery-plan.md#m1-t8) |
| <a id="up-30"></a>UP-30 | Slow or expensive mobile data | Users give up | Server rendering, small bundles, no auto-playing media; chat works on 3G | [M1-T10](05-delivery-plan.md#m1-t10), [M9-T3](05-delivery-plan.md#m9-t3) |
| <a id="up-31"></a>UP-31 | Practitioner changes availability after slots are booked | Conflicts | Existing bookings kept; blocking a booked slot needs confirmation and refunds the client | [M2-T7](05-delivery-plan.md#m2-t7) |
| <a id="up-32"></a>UP-32 | Monthly charge job runs twice | Double charge | Idempotency key per schedule and period; unique constraint on payments | [M7-T2](05-delivery-plan.md#m7-t2) |
| <a id="up-33"></a>UP-33 | Person in crisis lands on the site | Safety | Crisis page reachable from every page; booking flow isn't presented as urgent help | [M3-T1](05-delivery-plan.md#m3-t1) |
| <a id="up-34"></a>UP-34 | Practitioner's bank details are wrong | Payouts fail | Account name resolved via Paystack before saving; publication blocked until valid | [M2-T8](05-delivery-plan.md#m2-t8) |
| <a id="up-35"></a>UP-35 | Daily attendance webhooks missing | Wrong outcome | Fallback: query Daily for participants after session; else "needs review" | [M5-T3](05-delivery-plan.md#m5-t3) |
| <a id="up-36"></a>UP-36 | Reminder or job queue backs up | Late reminders | Job metrics and alert if any job waits more than 10 min | [M1-T9](05-delivery-plan.md#m1-t9) |
| <a id="up-37"></a>UP-37 | Fake or retaliatory reviews (practitioner reviewing themselves, a competitor, an angry client after a refund dispute) | Unfair ranking | Only clients with a completed session can rate, once per booking; reports go to admins; ratings removed only for confirmed fraud with a logged reason | [M11-T1](05-delivery-plan.md#m11-t1), [M11-T3](05-delivery-plan.md#m11-t3) |
| <a id="up-38"></a>UP-38 | A review reveals the client's identity or health details | Privacy breach | Anonymous display; warning before submitting; anyone can report; admins hide text quickly | [M11-T1](05-delivery-plan.md#m11-t1), [M11-T3](05-delivery-plan.md#m11-t3) |
| <a id="up-39"></a>UP-39 | New practitioners with no ratings never get booked, or one rating swings their rank | Unfair ranking | "New on Wellora" until 3 ratings; Bayesian average in ranking | [M11-T2](05-delivery-plan.md#m11-t2), [M11-T4](05-delivery-plan.md#m11-t4) |
| <a id="up-40"></a>UP-40 | Staff or practitioners try to change scores | Loss of trust | No edit path for ratings; every moderation action audited | [M11-T3](05-delivery-plan.md#m11-t3) |
| <a id="up-41"></a>UP-41 | OpenRouter or Gemini is down, slow or rate-limited | No recommendations | 10 s timeout, then filter-based results; alert on error rate | [M12-T2](05-delivery-plan.md#m12-t2), [M12-T5](05-delivery-plan.md#m12-t5) |
| <a id="up-42"></a>UP-42 | Client text tries to make the AI give advice or reveal its instructions (prompt injection) | Harmful or off-policy output | Output limited to a strict schema from a fixed list; summary length-capped and validated; no free-form AI text shown | [M12-T4](05-delivery-plan.md#m12-t4) |
| <a id="up-43"></a>UP-43 | Description shows crisis signs | Safety | Crisis contacts first; psychologists not presented as emergency help | [M12-T3](05-delivery-plan.md#m12-t3) |
| <a id="up-44"></a>UP-44 | AI extracts the wrong needs, or the description is in Pidgin, Yoruba, Igbo or Hausa | Poor matches | Client edits the needs before results; evaluation set includes local-language examples | [M12-T4](05-delivery-plan.md#m12-t4), [M12-T6](05-delivery-plan.md#m12-t6) |
| <a id="up-45"></a>UP-45 | Embedding model changes or is retired | Old and new vectors don't compare | Model version stored per vector; re-embed all profiles in a job before switching | [M12-T1](05-delivery-plan.md#m12-t1) |
| <a id="up-46"></a>UP-46 | Abuse or a bug runs up AI costs | Budget overrun | Per-user limit (e.g. 5 matches per day); monthly budget cap with alert; kill switch | [M12-T2](05-delivery-plan.md#m12-t2), [M12-T6](05-delivery-plan.md#m12-t6) |
| <a id="up-47"></a>UP-47 | OpenRouter routes a request to a provider that keeps data | Privacy breach | Adapter always sends `zdr: true` and `data_collection: "deny"`; test asserts both on every request | [M12-T2](05-delivery-plan.md#m12-t2) |
| <a id="up-48"></a>UP-48 | A booking is saved but its job never reaches the queue, or Redis is down | Missing room, reminder, outcome or charge | Outbox in the same transaction; relay retries until Redis is back; reconciliation jobs check for confirmed bookings without rooms or outcomes | [M1-T4](05-delivery-plan.md#m1-t4) |
| <a id="up-49"></a>UP-49 | Redis memory fills up | Jobs and cache writes fail | Every cache key has an expiry; alert at 70% memory; split the cache into its own Redis if it grows | [M1-T4](05-delivery-plan.md#m1-t4), [M1-T9](05-delivery-plan.md#m1-t9) |
| <a id="up-50"></a>UP-50 | Cache shows a slot or profile that has changed | Client sees outdated availability | Short expiry (60 s); cache cleared on booking and availability changes; booking always re-checked in Postgres | [M3-T3](05-delivery-plan.md#m3-t3) |
| <a id="up-51"></a>UP-51 | Paystack reports a recurring charge as pending for hours | Double charge if retried | No retry while pending; resolve by webhook or verify; sessions stay awaiting payment | [M7-T3](05-delivery-plan.md#m7-t3) |
| <a id="up-52"></a>UP-52 | Card lost, stolen, closed or authorization revoked | Pointless retries, bank flags | Don't retry; ask for a new card immediately | [M7-T3](05-delivery-plan.md#m7-t3) |
| <a id="up-53"></a>UP-53 | Client disputes a charge with their bank | Lost money, repeated disputes | Freeze schedule, stop charges, alert admin | [M7-T7](05-delivery-plan.md#m7-t7) |
| <a id="up-54"></a>UP-54 | A session's time arrives while its period is still unpaid (e.g. jobs delayed) | Unpaid session happens | Join endpoint refuses sessions awaiting payment; at start time they're cancelled and the practitioner notified | [M7-T3](05-delivery-plan.md#m7-t3) |
| <a id="up-55"></a>UP-55 | Client pays manually while a retry is queued, or the retry and payment land together | Double charge | Paying cancels queued retries; the charge job checks the period is still unpaid inside the idempotency lock before charging | [M7-T3](05-delivery-plan.md#m7-t3) |
| <a id="up-56"></a>UP-56 | Client cancels or pauses between the notice and the charge | Unwanted charge | The charge job re-checks schedule status before charging | [M7-T4](05-delivery-plan.md#m7-t4) |
| <a id="up-57"></a>UP-57 | Paystack rejects or errors on an approved refund | Client not refunded | Retry with the same idempotency key; after 3 failures flag the admin and tell the client it's delayed | [M4-T6](05-delivery-plan.md#m4-t6) |
| <a id="up-58"></a>UP-58 | Practitioner double-clicks Withdraw, or a manual withdrawal and the auto-payout run together | Paid twice | One payout in progress per practitioner (database lock); idempotency key per request | [M13-T4](05-delivery-plan.md#m13-t4) |
| <a id="up-59"></a>UP-59 | Bank rejects a payout | Practitioner not paid | Amount back to Available exactly once; practitioner asked to fix bank details; admin alerted | [M13-T5](05-delivery-plan.md#m13-t5) |
| <a id="up-60"></a>UP-60 | Payout webhook is lost | Payout stuck in processing | Worker re-checks processing payouts with Paystack after 1 hour; reconciliation flags mismatches | [M13-T5](05-delivery-plan.md#m13-t5) |
| <a id="up-61"></a>UP-61 | Funds would be held longer than Paystack allows (bookings far ahead, monthly recurring) | Paystack may release or refuse holds | Keep at least one transfer every 60 days (weekly payouts do this) so the balance isn't auto-settled; confirm the Nigeria rule with Paystack ([Q-18](06-assumptions-risks-questions.md#q-18)); if a per-payment limit exists, charge recurring schedules every 2 weeks | [M13-T0](05-delivery-plan.md#m13-t0) |
| <a id="up-62"></a>UP-62 | Admin changes the refund window or minimum while shares are in progress | Unfair or confusing changes | New settings apply only to sessions completed after the change; audited | [M13-T6](05-delivery-plan.md#m13-t6) |
| <a id="up-64"></a>UP-64 | SMS provider is down or a number is on DND | Client misses a reminder | Transactional route for DND; email and in-app always sent too; failed SMS retried once, then logged | [M1-T8](05-delivery-plan.md#m1-t8) |
| <a id="up-65"></a>UP-65 | Voice note upload fails or is cut off on a weak connection | Lost or broken message | Recording kept locally until the upload finishes; message sent only after the file is confirmed; retry from the outbox | [M6-T7](05-delivery-plan.md#m6-t7) |
| <a id="up-66"></a>UP-66 | Client sends while the practitioner is closing the chat | Message slips through after close | The open check and the insert run in one transaction; a rejected message stays in the outbox marked "not sent" | [M6-T8](05-delivery-plan.md#m6-t8) |
| <a id="up-63"></a>UP-63 | Release job runs twice or late | Share released twice or early | Release is idempotent per earning; job re-checks for open refund requests and reviews | [M13-T2](05-delivery-plan.md#m13-t2) |

## Security, privacy, and compliance

### Threat model

| Attacker | Target | How | Controls |
| :---- | :---- | :---- | :---- |
| Outsider | Client accounts | Credential stuffing, phishing, stolen ID token | Firebase Authentication abuse protections; verify ID tokens with Firebase Admin; API rate limits; email notice on password change |
| Signed-in client | Other clients' data | Changing IDs in requests (broken access control) | Ownership checks, UUIDs, cross-account tests ([NFR-7](03-requirements.md#nfr-7)) |
| Malicious practitioner | Payouts | Withdrawing more than earned, or changing bank details to someone else's account | Ledger-based balance; one payout at a time; bank detail changes need re-verification and email confirmation, with a 24-hour hold on payouts after a change |
| Anyone with a stolen Paystack secret key | Wellora's balance | Sending transfers to their own account | Transfer approval URL checks every transfer against the ledger; daily payout limit and alerts; key only in API and worker; rotation ([NFR-19](03-requirements.md#nfr-19)) |
| Anyone | Free sessions | Forged payment webhooks, replayed join tokens | Signature checks + API re-verification; per-person expiring tokens |
| Malicious practitioner | Client data beyond their clients | Querying clients they've never booked | Chat and booking queries scoped to existing bookings |
| Insider (admin) | Chat and test content | Browsing sensitive data | Admins can't read chat except reported messages; scores visible only to the psychologist; every sensitive read logged |
| Supply chain | Build and dependencies | Compromised npm package | Lockfile, Dependabot, `npm audit` in CI, minimal dependencies |
| Uploader | Admin reviewers | Malicious files | Type and size allowlist; served as downloads from the storage bucket's domain, not ours |
| AI vendors and their subprocessors | Client descriptions | Retention or training on health text | Consent first; Gemini paid tier; OpenRouter zero-retention routing; send only a needs summary for embedding; no raw text stored |
| Browser attacker | Sessions | XSS, CSRF | React escaping, strict Content Security Policy, SameSite cookies, CSRF protection on state-changing requests |

### Sensitive data inventory

| Data | Sensitivity | Where | Who can see |
| :---- | :---- | :---- | :---- |
| Chat messages and voice notes | High (health) | Postgres; voice notes in the storage bucket | The two participants; admins only for reported messages |
| Test answers and scores | High (health) | Postgres | Client (answers), psychologist (answers + score) |
| Preferences (needs) | High (health) | Postgres | Client; used for ranking only |
| Booking history | Medium (reveals care) | Postgres | Client, practitioner, admins |
| Practitioner identity documents | High (identity) | Storage bucket (beta: Railway; launch: Google Cloud Storage, encrypted) | Practitioner, admins |
| Client description for AI matching | High (health) | In memory during the request; sent to OpenRouter and Gemini | Client only; never stored unless the client saves it |
| Payment references | Medium | Postgres | Admins; client sees own receipts. No card data ever stored |
| Contact details (email, phone) | Medium | Postgres; phone also sent to Termii for SMS | Self, admins, practitioner sees client's name only |

Pre-launch compliance items (from [GW-1](01-overview.md#groundwork)): privacy notice, consent records, data protection impact assessment, cross-border transfer basis for Railway (EU), Daily, Resend, Termii, Sentry and PostHog, and NDPC registration if required.

## Observability and operations

- **Logging:** structured JSON logs (pino) with request ID and user ID; a redaction list strips message bodies, answers, preference text, tokens and emails.
- **Errors:** Sentry on web, API and worker; personal data scrubbing on.
- **Metrics and alerts:** webhook failures, Paystack verify failures, unreconciled payments older than 1 hour, job queue delay over 10 minutes, failed monthly charges, Daily room creation errors, uptime checks on web and API health endpoints. Alerts go to a team email/Slack channel.
- **Deploys:** GitHub → Railway, staging first, then production after checks pass. Rollback is redeploying the previous build. Database migrations follow expand-then-contract so the previous build keeps working.
- **Backups:** Redis holds only queue state and cache, rebuildable from Postgres and the outbox; daily Postgres backups (Railway), 14-day retention, plus a weekly logical dump to the storage bucket; restore drill before launch.
- **Runbooks:** payment mismatch, Daily outage, practitioner suspension, data deletion request, security incident ([M10-T2](05-delivery-plan.md#m10-t2)).

## Testing strategy

| Level | What | Tools |
| :---- | :---- | :---- |
| Unit | Pricing and refund policy, slot generation, recurring period maths, test scoring, timezone handling | Vitest |
| Integration | API against a real Postgres: booking holds, payment webhooks (signed fixtures), refunds, attendance outcome rules, chat persistence, access control for every resource | Vitest + Testcontainers or CI Postgres service |
| Provider contract | Paystack and Daily in test mode: checkout, charge authorization, refunds, transfers and transfer approval, room and token creation, webhook delivery | Paystack test keys, Daily dev account, webhook tunnel |
| End-to-end | Critical journeys: book and pay; join session; chat; recurring setup; refund request; admin verification; test and certificate | Playwright |
| AI evaluation | Fixed set of anonymised example descriptions (including local languages and crisis cases) with expected needs and acceptable matches; run on every prompt or model change | Script in CI, manual review of failures |
| Load | 50 concurrent API users; 200–500 concurrent chat sockets | k6 |
| Security | Access-control test suite, dependency audit, OWASP ZAP baseline scan, manual review of auth and webhooks | CI + manual |
| Accessibility and devices | axe checks; low-end Android on throttled network | axe, Playwright, real devices |

**Must always pass before deploy:** payment webhook idempotency, booking double-booking, access-control suite, refund flow, monthly charge idempotency, test-score visibility.

Next: [Delivery plan](05-delivery-plan.md)
