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
    API["API (Fastify + Socket.IO)"]
    WRK["Worker (BullMQ jobs)"]
    RD[("Redis: jobs and cache")]
    DB[("PostgreSQL")]
  end

  subgraph External["External services"]
    PS["Paystack"]
    DY["Daily"]
    RS["Resend"]
    TM["Termii SMS"]
    R2["Railway Storage Bucket"]
    SE["Sentry / PostHog"]
    AI["OpenRouter (LLM)"]
    GE["Gemini Embedding"]
  end

  C --> WEB
  P --> WEB
  A --> WEB
  WEB -->|"REST (HTTPS)"| API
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
  WRK -->|"emails"| RS
  WRK -->|"SMS"| TM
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
| API (Fastify) | Business rules, auth (Better Auth), REST endpoints, Socket.IO chat, webhook receivers | The only service that writes to the database on user request |
| Worker | Scheduled and retried jobs: reminders, monthly charges, payment reconciliation, licence expiry, attendance fallback, deletion | Same codebase as the API, separate process; every job is idempotent |
| PostgreSQL | System of record, including the job outbox table | Accessed only by API and worker; always wins over the cache |
| Redis | BullMQ job queue, short-lived cache (directory, slot lists), rate-limit counters; later the Socket.IO adapter | `noeviction` with persistence; every cache key has an expiry time; memory alert at 70% |
| Paystack | Card payments into Wellora's balance, saved-card charges, refunds, transfers to practitioners, transfer approval callbacks | Behind `PaymentProvider` and `PayoutProvider` interfaces; Flutterwave is the planned `PaymentProvider` fallback, not built for the MVP |
| Daily | Video rooms, join tokens, attendance webhooks; call screen via Daily SDK inside the web app | Behind `VideoProvider` interface (server) and a `VideoCall` component (web) |
| Resend | Transactional email | Behind `EmailProvider` interface |
| Termii | Transactional SMS and phone verification codes | Behind `SmsProvider` interface; Africa's Talking is the planned fallback; no health or practitioner details in any SMS |
| Storage bucket | Practitioner evidence documents, certificates and chat voice notes (Railway Storage Bucket in beta; Google Cloud Storage from launch) | Private bucket behind a `FileStorage` interface; access only through short-lived presigned URLs |
| OpenRouter / Gemini | Language model for needs extraction and crisis check; embeddings for descriptions and practitioner profiles | Behind `LlmProvider` and `EmbeddingProvider`; called only after consent; zero-retention settings enforced in the adapter |

## Critical path views

The diagram above is the full map. The views below split it into the nine critical paths, each showing only the components that path touches. Steps are numbered in time order. Solid arrows are requests; dashed arrows are responses or events that arrive later (webhooks, socket pushes). Only the failure branch that matters most for each path is drawn; the rest are in [Unhappy paths](#unhappy-paths).

| Path | Requirements | Components |
| :---- | :---- | :---- |
| [CP-1 Practitioner onboarding](#cp-1-practitioner-onboarding-and-verification) | FR-43, FR-45–FR-48 | Web, API, Postgres, Storage bucket, Paystack, Worker, Resend |
| [CP-2 Discover, book and pay](#cp-2-discover-book-and-pay) | FR-9–FR-15 | Web, API, Postgres, Paystack, Worker, Resend |
| [CP-3 Video session and attendance](#cp-3-video-session-and-attendance) | FR-24–FR-28 | Web (Daily SDK), API, Daily, Postgres, Worker |
| [CP-4 Chat](#cp-4-chat) | FR-29–FR-33, FR-87, FR-88 | Web, API (Socket.IO), Postgres, Storage bucket, Worker, Resend |
| [CP-5 Cancel and refund](#cp-5-cancel-and-refund) | FR-16, FR-17 | Web, API, Postgres, Paystack, Worker |
| [CP-6 Monthly recurring charge](#cp-6-monthly-recurring-charge) | FR-19–FR-21 | Worker, Postgres, Paystack, Resend |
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

Read it in two steps: the **domain map** shows how the five areas connect, then each area has its own diagram with only the columns that matter (keys, statuses, money, and anything a rule depends on). An entity from another area appears as a stub with just its `id`, so every diagram stands on its own. Full column lists live in the Drizzle schema, not here.

Conventions: `PK` primary key, `FK` foreign key, `UK` unique. Money is integer kobo; times are UTC.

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
    string rule "day, time, weekly or fortnightly"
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
    int rating "1 to 10"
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

### Access and retention

| Entity | Who can see it | Kept for |
| :---- | :---- | :---- |
| User, ClientProfile | Self; admins | Until account deletion |
| PractitionerProfile, VerificationRecord, EvidenceDocument | Practitioner (own, non-credential fields editable); admins | While active + 6 years (to confirm, [Q-11](06-assumptions-risks-questions.md#q-11)) |
| Booking, RecurringSchedule | Client, practitioner, admins | Anonymised on client deletion |
| Payment, Refund | Admins; client sees own receipts | 6 years, anonymised |
| Earning, Payout | Practitioner (own); admins | 6 years, anonymised |
| PayoutSettings | Admins | Kept; every change audited |
| VideoRoom, AttendanceEvent | System; admins | 1 year |
| Conversation, Message (including voice note files) | The two participants; admins only for reported messages | Deleted with client account |
| TestAttempt, TestAnswer, Certificate | Client (answers, certificate); psychologist (score); admins via audit | Deleted with client account |
| Review | Public as "Verified client"; admins moderate | Text deleted on client deletion, rating kept anonymised |
| PractitionerEmbedding, RecommendationLog | System; client (own log); admins | Embedding replaced on profile change; log deleted with client account |
| AuditLog | Admins, append-only | 2 years |
| Notification | Recipient | 90 days (proposed) |

## API and integration contracts

**Conventions:** JSON over HTTPS under `/v1`. Auth via Better Auth session cookie (HttpOnly, Secure, SameSite=Lax). Errors use `{ "error": { "code": "SLOT_TAKEN", "message": "..." } }` with stable codes. All money as integer kobo. All times ISO 8601 UTC. Mutating endpoints that touch money accept an `Idempotency-Key` header; a repeated key returns the first response.

| Area | Main endpoints / events |
| :---- | :---- |
| Discovery | `GET /v1/practitioners?service=&language=&feeMax=&from=` · `GET /v1/practitioners/:id` · `GET /v1/practitioners/:id/slots?from=&to=` |
| Booking | `POST /v1/bookings` (hold slot, returns Paystack checkout URL) · `GET /v1/bookings` · `POST /v1/bookings/:id/cancel` · `POST /v1/bookings/:id/reschedule` · `GET /v1/bookings/:id/join` (returns room URL and personal token inside the window) |
| Recurring | `POST /v1/schedules` · `PATCH /v1/schedules/:id` (pause, resume, change) · `DELETE /v1/schedules/:id` |
| Refunds | `POST /v1/refund-requests` · `GET /v1/refund-requests` · admin `POST /v1/admin/refund-requests/:id/decision` |
| Chat (REST) | `GET /v1/conversations` · `GET /v1/conversations/:id/messages?before=` · `POST /v1/conversations/:id/voice-uploads` (presigned upload URL) · `GET /v1/messages/:id/audio` (short-lived playback URL) · practitioner `POST /v1/conversations/:id/close` and `/reopen` |
| Chat (Socket.IO) | Client → server: `message:send { conversationId, clientMessageId, body }` or `{ conversationId, clientMessageId, audioKey, audioSeconds }`, `message:read`. Server → client: `message:new`, `message:ack { clientMessageId, id }`, `conversation:updated`. Socket auth uses the session cookie; each socket joins only rooms for its own conversations |
| Testing | `GET /v1/test-attempts/:id` · `PUT /v1/test-attempts/:id/answers/:questionId` · `POST /v1/test-attempts/:id/submit` · psychologist `GET /v1/practitioner/test-attempts/:id` (with score) · `POST /v1/practitioner/test-attempts/:id/complete` · `GET /v1/certificates/:id` |
| Payouts | `GET /v1/practitioner/earnings` · `POST /v1/practitioner/payouts` (Idempotency-Key) · `PUT /v1/practitioner/payout-preferences` (weekly auto-payout) · admin `PUT /v1/admin/payout-settings` · `POST /webhooks/paystack/transfer-approval` (approve only ledger-matched transfers) · transfer success, failure and reversal webhooks |
| Practitioner | `PATCH /v1/practitioner/profile` · `PUT /v1/practitioner/availability` · `POST /v1/practitioner/blocks` · `PUT /v1/practitioner/payout-account` · `GET /v1/practitioner/earnings` |
| Reviews | `POST /v1/bookings/:id/review` · `PATCH /v1/reviews/:id` (within 14 days) · `GET /v1/practitioners/:id/reviews` · `POST /v1/reviews/:id/report` · admin `POST /v1/admin/reviews/:id/moderation` |
| AI recommendations | `POST /v1/ai-consent` · `POST /v1/match` (description in, editable needs and results out; raw text discarded after the request) · `POST /v1/recommendations/:id/report` · admin `PUT /v1/admin/ai-settings` (kill switch) |
| Admin | `POST /v1/admin/invitations` · `GET /v1/admin/practitioners/:id/verification` · `POST /v1/admin/practitioners/:id/decision` · `GET /v1/admin/reconciliation?date=` · `GET /v1/admin/audit-log` |
| Webhooks in | `POST /webhooks/paystack`: verify `x-paystack-signature` (HMAC-SHA512 of raw body with secret key), then re-verify the transaction via Paystack's verify endpoint before acting · `POST /webhooks/daily`: verify Daily's webhook signature; dedupe on event type + session ID |
| Outbound | Paystack: initialize transaction, charge authorization, refund, resolve account number, create transfer recipient, create transfer · Daily: create room (private, recording off, expiry), create meeting token (`exp`, `eject_at_token_exp`), get meeting participants (fallback) · Resend: send email · Termii: send SMS, send and verify one-time codes |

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
| <a id="up-22"></a>UP-22 | Verification email not received or email mistyped | Can't book | Resend link; change email before verifying | [M1-T5](05-delivery-plan.md#m1-t5) |
| <a id="up-23"></a>UP-23 | Client deletes account with upcoming bookings or an active schedule | Orphaned bookings, unpaid practitioners | Deletion blocked until bookings are cancelled (policy applies) and schedule ended; then cascade delete | [M1-T11](05-delivery-plan.md#m1-t11), [M6-T6](05-delivery-plan.md#m6-t6) |
| <a id="up-24"></a>UP-24 | Client in another timezone; practitioner changes timezone | Wrong-time sessions | UTC storage; times shown in viewer's timezone with label | [M2-T7](05-delivery-plan.md#m2-t7), [M4-T1](05-delivery-plan.md#m4-t1) |
| <a id="up-25"></a>UP-25 | Malicious or oversized evidence upload | Malware, storage abuse | Allow only PDF/JPG/PNG up to 10 MB; private bucket; downloads as attachments via presigned URL | [M2-T2](05-delivery-plan.md#m2-t2) |
| <a id="up-26"></a>UP-26 | Admin suspends or refunds by mistake | Harm to practitioner or money loss | Confirmation with reason; reactivation path; refunds need a second confirmation | [M2-T3](05-delivery-plan.md#m2-t3), [M4-T6](05-delivery-plan.md#m4-t6) |
| <a id="up-27"></a>UP-27 | Bad deploy | Outage | One-click rollback on Railway; migrations are backward compatible (expand, then contract) | [M1-T3](05-delivery-plan.md#m1-t3), [M10-T2](05-delivery-plan.md#m10-t2) |
| <a id="up-28"></a>UP-28 | Database loss or corruption | Data loss | Daily backups, tested restore | [M9-T4](05-delivery-plan.md#m9-t4) |
| <a id="up-29"></a>UP-29 | Email provider daily cap hit | Missed reminders | Email queue with retries; alert at 80% of daily cap; upgrade plan before launch if needed | [M1-T8](05-delivery-plan.md#m1-t8) |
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
| Outsider | Client accounts | Credential stuffing, phishing | Rate limits, lockout, breached-password check (Better Auth plugin), email notice on password change |
| Signed-in client | Other clients' data | Changing IDs in requests (broken access control) | Ownership checks, UUIDs, cross-account tests ([NFR-7](03-requirements.md#nfr-7)) |
| Malicious practitioner | Payouts | Withdrawing more than earned, or changing bank details to someone else's account | Ledger-based balance; one payout at a time; bank detail changes need re-verification and email confirmation, with a 24-hour hold on payouts after a change |
| Anyone with a stolen Paystack secret key | Wellora's balance | Sending transfers to their own account | Transfer approval URL checks every transfer against the ledger; daily payout limit and alerts; key only in API and worker; rotation ([NFR-19](03-requirements.md#nfr-19)) |
| Anyone | Free sessions | Forged payment webhooks, replayed join tokens | Signature checks + API re-verification; per-person expiring tokens |
| Malicious practitioner | Client data beyond their clients | Querying clients they've never booked | Chat and booking queries scoped to existing bookings |
| Insider (admin) | Chat and test content | Browsing sensitive data | Admins can't read chat except reported messages; scores visible only to the psychologist; every sensitive read logged |
| Supply chain | Build and dependencies | Compromised npm package | Lockfile, Dependabot, `pnpm audit` in CI, minimal dependencies |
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
