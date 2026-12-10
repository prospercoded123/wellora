# Tech Stack and Tools

Approved by user: **core stack, Paystack, Daily and phased scope on 8 December 2026; NestJS and Firebase Authentication on 10 December 2026** | Prices checked: 8 December 2026

Added 10 December 2026, **awaiting approval:** Flutterwave as a planned payment fallback ([DR-4](#dr-4-payment-provider)), SMS through Termii with a planned fallback ([DR-11](#dr-11-sms-provider)), voice notes in chat ([DR-2](#dr-2-self-hosted-chat-on-socketio)).

**Constraints that shape every choice:** a small team (2–4 developers), TypeScript end to end, a pilot-ready MVP in about 2–3 months, and under $100/month for infrastructure at pilot scale. So the stack favours managed services, one language, one hosting platform and free tiers, without locking sensitive data into vendors we can't leave.

## Core stack

| Layer | Recommendation | Why | Alternatives considered |
| :---- | :---- | :---- | :---- |
| Repository tooling | Keep the existing npm-managed project and the NestJS API/worker in `backend/`; do not require pnpm or Turborepo | Avoids changing the working backend location and package manager; frontend ownership can be handled independently | pnpm workspaces + Turborepo |
| Web app | Next.js (App Router), React, Tailwind CSS, shadcn/ui | Fast to build responsive UI; server rendering keeps public pages fast on weak connections | Remix, Vite + React SPA |
| API | Node.js with NestJS (Express adapter), Zod validation, REST + Socket.IO for chat | Structured modules and dependency injection; fits the existing API and supports long-lived WebSocket connections | Fastify; plain Express |
| Real-time chat | Socket.IO on the API server, Postgres as the message store | No per-message vendor fees, data stays in our database, simple to scale to the pilot | Ably (free 6M messages/month, but chat content passes through a third party), Supabase Realtime |
| Database | PostgreSQL on Railway using an image with the pgvector extension (e.g. `pgvector/pgvector`), Drizzle ORM | Relational data (bookings, payments, ledger) needs transactions; pgvector adds vector search for AI recommendations in the same database | Neon (good free tier, separate vendor), Supabase |
| Background jobs | BullMQ on Redis, run by a separate worker service | Reminders, monthly charges, retries, outcome checks and expiry jobs, with delays, retries and a ready-made dashboard; the same Redis also serves as cache ([DR-9](#dr-9-redis-for-jobs-and-cache)) | pg-boss (jobs in Postgres; no extra service, but no shared cache) |
| Cache and shared state | Redis on Railway (one instance, persistent volume) | Caches directory and slot lists, stores rate-limit counters, and later lets Socket.IO run on more than one API instance | None (everything from Postgres) |
| Auth | Firebase Authentication client SDK, verified by Firebase Admin in the NestJS API; app profiles and roles stay in PostgreSQL | Reuses the existing Firebase integration; Firebase manages credentials and ID tokens while the API owns Wellora roles and authorization | Better Auth; Clerk |
| Transactional email | Gmail SMTP through an `EmailProvider` adapter; credentials supplied with a Google App Password | Temporary low-setup provider while the pilot is small; email sends go through the Redis-backed queue | Resend; Postmark |
| File storage | Railway Storage Buckets (S3-compatible), private, presigned URLs for upload and download. **Beta only:** move to Google Cloud Storage with encryption at rest before public launch ([DR-8](#dr-8-file-storage)) | Same platform and bill as everything else; free egress; holds practitioner documents and certificates | Cloudflare R2, AWS S3 |
| PDF certificates | `@react-pdf/renderer` in the API | Generates certificate PDFs in code, no service | A PDF API service |
| Hosting | Railway Pro, EU West (Amsterdam) region: web, API and Postgres | One platform for all services, team seats included, closest region to Nigeria | Vercel Pro for web + Railway for API (two platforms); Fly.io; Render |
| Errors and logs | Sentry (free tier) + Railway logs | Error alerts with stack traces | Better Stack, Axiom |
| Product analytics | PostHog Cloud EU (free tier), configured to never capture health or chat content | Funnel metrics from [01-overview](01-overview.md#success-metrics) | Plausible (no funnels), none |
| AI recommendations | OpenRouter for the language model; Google Gemini Embedding (`gemini-embedding-001`) for embeddings; pgvector cosine search in Postgres | Chosen by the user; OpenRouter lets us switch models without code changes and enforce zero-data-retention routing; vectors stay in our own database | Local open-source embedding model (no data leaves our server), direct model APIs |

## External services and integrations

### Video sessions ([DR-3](#dr-3-video-provider))

Sessions run **inside Wellora** using the provider's SDK. Phase 1 embeds the provider's ready-made call screen; phase 2 (optional) replaces it with our own call screen.

| Option | Pricing (checked 8 Dec 2026) | Fit | Caveats | Source |
| :---- | :---- | :---- | :---- | :---- |
| **Daily (recommended)** | 10,000 free participant-minutes/month, then about $0.004 per participant-minute | Private room per booking via API; SDKs for web/React, iOS, Android, React Native, Flutter; ready-made call screen (Prebuilt) can be embedded in our app, or build a custom one with `@daily-co/daily-react`; per-person meeting tokens that expire and can eject at expiry | Rates above the free tier come from third-party pages ([A-10](06-assumptions-risks-questions.md#a-10)); data processed outside Nigeria | [daily.co/pricing](https://www.daily.co/pricing/video-sdk/), [meeting tokens](https://docs.daily.co/reference/rest-api/meeting-tokens) |
| Whereby Embedded | Free 2,000 participant-minutes; Build plan $9.99/month + $0.004/min | Rooms by API, embeddable | Free tier covers only ~20 sessions/month | [whereby.com](https://whereby.com/information/embedded/pricing) |
| Zoom Video SDK | 10,000 free min/month, then $0.0035/min (~$18 pilot, ~$490 at 10x) | SDK only: you build the call screen; regions include Germany and the Netherlands, none in Africa | Web SDK quality complaints (defaults to 360p, frequent browser bug fixes); reports of sessions routing via the US despite EU settings; sign-up sometimes pushed to sales | [rates](https://explore.zoom.us/docs/en-us/video-sdk-rates.html), [regions](https://devforum.zoom.us/t/default-data-center-region-selection-behaviour-prior-to-the-recent-video-sdk-jwt-changes/75173), [forum](https://devforum.zoom.us/t/zoom-video-sdk-web-video-quality-lower-than-zoom-meeting-in-browser-on-same-pc-network-expected/140883) |
| Zoom (Meetings API) | Pro about $14–17 per licensed host per month; free accounts cut meetings at 40 minutes | Familiar to users; meetings by API | Each practitioner needs a paid seat (10 practitioners ≈ $150+/month, over budget); concurrency per licence unconfirmed ([A-11](06-assumptions-risks-questions.md#a-11)); clients may need the Zoom app | [Zoom Pro](https://explore.zoom.us/en/collaboration-tools/zoom-one-pro), [dev forum](https://devforum.zoom.us/t/pricing-of-zoom-api-integration/18255/2) |

**Pilot sizing:** one 50-minute session with two people uses 100 participant-minutes, so Daily's free tier covers about 100 sessions a month. Each session above that costs about $0.40.

**Does Daily work well? Reviews and latency (checked 8 Dec 2026):**

| Question | Finding | Source |
| :---- | :---- | :---- |
| What do users rate it? | G2: 4.5/5 from 64 reviews; highest scores for ease of use (9.2) and product direction (9.5); lowest for support quality (8.3). SaaSworthy: 4.7/5 from 55 ratings | [G2](https://www.g2.com/compare/daily-co-vs-zoom), [SaaSworthy](https://www.saasworthy.com/product/daily-co) |
| What do they praise? | Simplest SDK and integration to work with; reliable calls; good audio and video. A side-by-side test found call quality near identical to Twilio and better than self-hosted Jitsi under the same load | [Product Hunt](https://www.producthunt.com/products/daily), [Cadence review](https://cadence.withremote.ai/blog/daily-co-review), [Telphi](https://www.telphiconsulting.com/blog/twilio-vs-daily-co) |
| What do they complain about? | Occasional sound quality issues, bandwidth use, slow support responses, less control over custom call layouts | [SaaSworthy](https://www.saasworthy.com/product/daily-co), [Makerstack](https://makerstack.co/reviews/daily-review/), [Cadence review](https://cadence.withremote.ai/blog/daily-co-review) |
| How reliable is it? | Status trackers show high uptime with occasional incidents, e.g. June 2026 problems joining calls from certain ISPs/regions and a November 2026 recording issue (we don't record). One review counted two incidents in six months, each under 18 minutes. Daily added automatic failover to backup domains in 2026 | [StatusGator](https://statusgator.com/services/daily), [IsDown](https://isdown.app/status/daily/incidents/572383-localized-connection-issues), [Cadence review](https://cadence.withremote.ai/blog/daily-co-review) |
| Where are its servers? | Media servers in about 10 regions on AWS (US, Europe incl. Frankfurt, Asia). **No African region found.** The server is chosen near the first person to join, or pinned with the room's `geo` setting | [Global Mesh Network](https://docs.daily.co/docs/guides/architecture-and-monitoring/global-mesh-network), [EU region post](https://www.daily.co/blog/how-our-new-european-call-server-region-can-benefit-call-performance/) |
| What latency should Nigerian users expect? | Daily aims to keep network latency under 200 ms. With no African server, a Lagos–Lagos call routes through Europe. One measured Lagos→London hop was about 93 ms round trip, so expect very roughly 100–150 ms each way on good connections: usable for conversation, but not local-quality, and worse on congested mobile networks. **No Nigeria-specific reviews or measurements were found** | [Daily mesh blog](https://www.daily.co/blog/global-mesh-network/), [LowEndTalk Lagos benchmark](https://lowendtalk.com/discussion/177301/terrahosts-new-nigeria-location-benchmark-mini-review/p1) |
| Any independent reviews from Africa or Reddit? | None found. Most reviews are vendor-comparison blogs and review sites, so treat them as directional | — |

**Verdict:** Daily is well reviewed and reliable enough for the pilot, but its performance from Nigeria is unproven. A one-week spike in M5 ([M5-T0](05-delivery-plan.md#m5-t0)) measures real calls from Lagos on MTN, Airtel and Glo before we build on it. If quality is poor, the `VideoProvider` interface lets us switch.


### Payments ([DR-4](#dr-4-payment-provider))

| Option | Pricing (checked 8 Dec 2026) | Fit | Caveats | Source |
| :---- | :---- | :---- | :---- | :---- |
| **Paystack (recommended)** | Local cards 1.5% + ₦100, capped at ₦2,000 (₦100 waived under ₦2,500); international 3.9% + ₦100; no monthly fee; transfers ₦10–50 each plus ₦50 stamp duty on ₦10,000 or more | Card checkout; reusable card authorization for monthly charges; refunds API; manual payouts keep collections in Wellora's balance; Transfers API pays practitioners | Transfers need a registered business, manual payouts switched on and transfer OTP disabled ([DR-10](#dr-10-practitioner-payouts)); card is the only reusable method (bank direct debit is a separate mandate flow) | [pricing](https://support.paystack.com/hc/en-us/articles/360009881920), [transfers](https://support.paystack.com/en/articles/2132866), [recurring](https://paystack.com/docs/payments/recurring-charges) |
| Flutterwave (planned fallback, not built for the MVP) | Reported 2% local (1.4% + 0.6% platform fee); sources disagree on a ₦2,000 cap | Recurring charges and transfers exist | Pricing conflicting across sources ([A-13](06-assumptions-risks-questions.md#a-13)); generally higher than Paystack locally | [comparison](https://kolonell.com/en/blog/paystack-vs-flutterwave-pricing-nigeria-2026) |

### Other services

| Service | Purpose | Pricing (checked 8 Dec 2026) | Limits | Caveats | Source |
| :---- | :---- | :---- | :---- | :---- | :---- |
| Gmail SMTP | Transactional email through the selected Google account | Depends on account type | Daily quota and SMTP access vary by account; verify before launch | Use a configured daily attempt limit below the account quota; switch to a transactional provider if volume or deliverability requires it | [Gmail SMTP setup](https://support.google.com/a/answer/176600) |
| Resend (proposed alternative; awaiting approval) | Transactional email (verification, receipts, reminders) | Free 3,000/month, max 100/day; $20/month for 50,000 | 100/day cap on free | Gmail SMTP remains the current provider; confirm pricing and deliverability before switching ([A-14](06-assumptions-risks-questions.md#a-14)) | [comparison](https://dev.to/devtoolpicks/resend-vs-postmark-vs-mailgun-for-solo-developers-in-2026-5gfl) |
| Termii (proposed; awaiting approval) | Transactional SMS: booking confirmations, reminders, cancellations, failed charges, phone verification codes | About $0.011 per SMS in Nigeria (third-party figure; DND route costs more) | Sender ID must be registered; DND numbers need the transactional route | Official rate not published; confirm in the dashboard ([A-45](06-assumptions-risks-questions.md#a-45)) | [sent.dm](https://www.sent.dm/en/resources/sms-pricing/nigeria-sms-pricing) |
| Africa's Talking (planned SMS fallback) | Same as Termii | Not published for Nigeria; check the dashboard | Free sender ID in Nigeria, about one working day to set up | Not built for the MVP | [sender ID](https://help.africastalking.com/en/articles/2257657-how-do-i-get-a-sender-id-in-nigeria) |
| Railway Storage Buckets | Practitioner documents and certificates; chat voice notes proposed pending approval | $0.015 per GB-month; bucket egress and S3 API operations free; uploads from our services count as service egress ($0.05/GB) | Region chosen per bucket | — | Server-side encryption, versioning, object lock and lifecycle rules not yet supported | [docs](https://docs.railway.com/storage-buckets), [billing](https://docs.railway.com/storage-buckets/billing) |
| Railway | Hosting web, API, Postgres | Pro $20/month per workspace incl. $20 usage credit; RAM about $10/GB-month, CPU about $20/vCPU-month | Regions: US West, US East, EU West (Amsterdam), Singapore | No African region ([A-15](06-assumptions-risks-questions.md#a-15)) | [plans](https://docs.railway.com/pricing/plans), [regions](https://docs.railway.com/deployments/regions) |
| Sentry | Error tracking | Free developer tier | Event quota on free tier | Free tier limits not re-verified ([A-16](06-assumptions-risks-questions.md#a-16)) | sentry.io/pricing |
| PostHog | Product analytics | Free tier, EU cloud | Monthly event quota | Must exclude sensitive fields; free-tier limits not re-verified ([A-16](06-assumptions-risks-questions.md#a-16)) | posthog.com/pricing |
| OpenRouter | Language model calls for AI recommendations (needs extraction, crisis check) | Pass-through model pricing (model chosen per [Q-14](06-assumptions-risks-questions.md#q-14)) | Global | Per-account rate limits | Must send `provider: { zdr: true, data_collection: "deny" }` on every request; one analysis found "deny" alone still reached non-ZDR hosts; OpenRouter screens all traffic for CSAM | [ZDR docs](https://openrouter.ai/docs/guides/privacy/zero-data-retention), [DPA](https://openrouter.ai/data-processing-agreement), [analysis](https://levelup.gitconnected.com/openrouter-just-cut-3-providers-the-obvious-privacy-fix-isnt-the-right-one-ad0128362937) |
| Gemini API (`gemini-embedding-001`) | Embeddings for client descriptions and practitioner profiles | $0.15 per 1M input tokens | 100+ languages (Yoruba, Hausa, Igbo not confirmed) | Max 2,048 input tokens | **Paid tier only**: the free tier lets Google use content to improve products and its terms say not to send personal information; paid tier still logs briefly for abuse and may store data transiently in any country | [GA post](https://developers.googleblog.com/en/gemini-embedding-available-gemini-api/), [terms](https://ai.google.dev/gemini/terms) |

## Decision records

Status: DR-1 and DR-5 were updated to the user's decisions on 10 December 2026; the remaining records were approved on 8 December 2026.

### DR-1: NestJS API with a separate web app
- **Context:** chat needs long-lived WebSocket connections and monthly billing needs scheduled jobs. Both fit poorly in serverless functions.
- **Options:** single Next.js app; Next.js web + Fastify API; Next.js web + NestJS API.
- **Decision (updated 10 December 2026):** Keep the NestJS API in its current `backend/` location and use Next.js for the web app, with shared types where useful. Workspace tooling must preserve the API path.
- **Consequences:** the web app calls the API; it never touches the database directly. Nest modules, controllers and providers organize API features.

### DR-2: Self-hosted chat on Socket.IO
- **Context:** text-only chat between a client and their booked practitioner; history kept until the client deletes their account.
- **Options:** Socket.IO on our API; Ably; Pusher (free tier: 100 concurrent connections).
- **Decision (approved):** Socket.IO, messages stored in Postgres.
- **Voice notes (added 10 December 2026, awaiting approval):** recorded in the browser (MediaRecorder, Opus), uploaded to the private storage bucket by presigned URL, and sent as a message that points to the file. Played back through short-lived presigned URLs. Never transcribed.
- **Consequences:** no vendor sees chat content and no per-message cost. We own reconnection and delivery logic (Socket.IO handles most of it). Running more than one API instance later needs the Socket.IO Redis adapter, using the Redis we already run.

### DR-3: Video provider
- **Context:** video runs inside Wellora through an SDK; a private room per booking; attendance data for automatic outcomes; budget under $100/month.
- **Options:** Daily, Whereby, Zoom (see table above).
- **Decision (approved):** Daily. Webhooks (needed for attendance) require a card on file (pay-as-you-go plan). Its free tier covers about 100 sessions a month (pilot cost ≈ $20/month), it has a ready-made call screen we can embed in Wellora on day one and a React SDK for a custom screen later, its expiring per-person tokens directly meet the "only the booked client and practitioner" rule, and its webhooks give attendance for automatic session outcomes.
- **Consequences:** room creation sits behind a `VideoProvider` interface so we can switch to Whereby or Zoom without touching booking logic.

### DR-4: Payment provider
- **Context:** per-session, per-test and monthly recurring card payments in naira; Wellora keeps a commission; admin-processed refunds; practitioners paid after each session's refund window.
- **Options:** Paystack, Flutterwave.
- **Decision (approved):** Paystack. All payments land in Wellora's Paystack balance; monthly charges use the saved card (charge authorization) on our own schedule; practitioners are paid from the balance by Paystack Transfers ([DR-10](#dr-10-practitioner-payouts)). No subaccounts or split payments.
- **Consequences:** practitioner payouts are held and released by Wellora's rules (see [DR-10](#dr-10-practitioner-payouts)). We store only Paystack authorization codes, never card data. A `PaymentProvider` interface keeps Flutterwave possible later.
- **Fallback (planned, not in the MVP):** Flutterwave is the second payment provider. The MVP builds only the Paystack adapter, but nothing outside the adapter may depend on Paystack-specific fields: booking, refund and ledger code use our own payment IDs and statuses. Switching means a Flutterwave adapter, its webhook receiver and reconciliation. Payouts stay on Paystack ([DR-10](#dr-10-practitioner-payouts)), since they are paid from the Paystack balance; a Flutterwave payout path would need its own balance and is out of scope.

### DR-5: Firebase Authentication
- **Context:** the existing NestJS API already verifies Firebase ID tokens; user profiles, roles and consent records belong in Wellora's PostgreSQL database.
- **Options:** Firebase Authentication; Better Auth; Clerk.
- **Decision (updated 10 December 2026):** Keep Firebase Authentication for sign-up, sign-in, email verification and password reset. The client sends Firebase ID tokens; the API verifies them with Firebase Admin. PostgreSQL stores Wellora profiles and roles, not Firebase credentials.
- **Consequences:** authentication credentials and token lifecycle are managed by Firebase; API authorization remains Wellora's responsibility. Confirm Firebase project configuration, data-processing terms and admin multi-factor authentication support before launch.

### DR-11: Temporary transactional email provider
- **Context:** transactional email is needed before a dedicated provider has been selected.
- **Options:** Gmail SMTP; Resend; Postmark.
- **Decision (updated 10 December 2026):** Use Gmail SMTP temporarily, with credentials supplied by environment variables and a Google App Password.
- **Consequences:** Gmail sending quotas and deliverability depend on the account; configure a conservative daily attempt limit and move to a transactional provider if the pilot outgrows it.

### DR-6: One hosting platform in the EU
- **Context:** no mainstream PaaS has an African region; NDPA cross-border transfer rules apply.
- **Options:** Railway (Amsterdam); Vercel + Railway; Fly.io; AWS Cape Town (most complex).
- **Decision (approved):** Railway Pro, EU West (Amsterdam), for web, API and Postgres.
- **Consequences:** one bill and dashboard. Hosting outside Nigeria must be cleared in the legal review ([GW-1](01-overview.md#groundwork), [R-2](06-assumptions-risks-questions.md#r-2)).

### DR-7: AI recommendation providers
- **Context:** clients can describe their problem in their own words and get suggested practitioners. This sends health-related text to outside AI services.
- **Options:** local open-source embedding model on our server (no data leaves); direct model APIs; OpenRouter + Gemini Embedding.
- **Decision (approved by the user, 8 December 2026):** OpenRouter for language-model calls, Gemini Embedding for vectors, pgvector in our Postgres for search. Store vectors at 768 dimensions (within pgvector's 2,000-dimension index limit; 768-dimension output to confirm, [A-31](06-assumptions-risks-questions.md#a-31)).
- **Consequences:** health text leaves Nigeria and our infrastructure, so we need explicit in-flow consent, the Gemini paid tier, OpenRouter zero-data-retention routing on every call, and legal sign-off ([Q-16](06-assumptions-risks-questions.md#q-16), [R-13](06-assumptions-risks-questions.md#r-13)). Both sit behind `LlmProvider` and `EmbeddingProvider` interfaces so either can be replaced.

### DR-8: File storage
- **Context:** practitioner identity and licence documents and test certificates need private object storage. The MVP is tested with a small number of beta users before public launch.
- **Options:** Cloudflare R2; Railway Storage Buckets; Google Cloud Storage.
- **Decision (approved by the user, 8 December 2026):** Railway Storage Buckets for the beta, with private access through short-lived presigned URLs and no app-level encryption. Before public launch, move to Google Cloud Storage with encryption at rest configured ([A-34](06-assumptions-risks-questions.md#a-34)).
- **Consequences:** one fewer vendor during the beta. Railway doesn't yet offer server-side encryption, so beta documents are treated as if the bucket encrypts them; the move to Google Cloud Storage is a launch gate ([M9-T7](05-delivery-plan.md#m9-t7), [R-16](06-assumptions-risks-questions.md#r-16)). Storage sits behind a `FileStorage` interface (S3 API) so the move is a configuration and data copy, not a rewrite.

### DR-9: Redis for jobs and cache
- **Context:** the worker needs a job queue with delays and retries, and the app will need a cache sooner or later.
- **Options:** pg-boss in Postgres; BullMQ on Redis; both.
- **Decision (approved by the user, 8 December 2026):** BullMQ on one Railway Redis instance for jobs, also used as the cache and for rate-limit counters.
- **Consequences:**
  - BullMQ needs Redis set to `noeviction` with persistence on ([BullMQ docs](https://docs.bullmq.io/guide/going-to-production)). A cache normally wants keys evicted when memory fills, so on this shared instance every cache key must have an expiry time, and memory is alerted at 70%. If the cache grows, split it into a second Redis with `allkeys-lru`.
  - A booking (in Postgres) and its follow-up job (in Redis) can't be saved in one transaction. So jobs that must not be lost (room creation, outcome check, monthly charge, refund) are written to an **outbox table** in the same Postgres transaction, and a relay moves them into BullMQ. Reconciliation jobs catch anything missed ([UP-48](04-architecture.md#up-48)).
  - Postgres stays the source of truth. Booking holds and availability are always checked in Postgres, never only in the cache.

### DR-10: Practitioner payouts
- **Context:** practitioners shouldn't be paid for a session until its refund window has closed, and they need to see what they've earned and what they can withdraw now. Admins set the refund window and a minimum payout.
- **Options:** Paystack subaccounts with split payments (paid out automatically, or on a manual schedule we can't confirm we can release from our code); **Wellora's Paystack balance plus Transfers**; our own wallet outside Paystack (likely needs a Central Bank of Nigeria licence to hold customer funds).
- **Decision (approved by the user, 8 December 2026):** every payment settles into **Wellora's Paystack balance** (manual payouts switched on). Each session's practitioner share moves through Upcoming → In refund window → Available → Paid out in our ledger. Practitioners press **Withdraw** once their available balance passes the minimum, or turn on a weekly auto-payout, and we pay them with a **Paystack Transfer** to their saved bank account. Chosen because every step is documented by Paystack today.
- **What Paystack requires:**
  - A **registered** business (not starter) with normal compliance approved; Transfers are only for registered businesses ([Paystack: Transfers](https://support.paystack.com/en/articles/2132866)).
  - **Manual payouts** switched on so money stays in the balance: in Nigeria, sign the consent and request the Manual Payout Account under Settings → Accounts, then ask Paystack support to switch the schedule ([Paystack: manual payouts](https://support.paystack.com/en/articles/2131074)).
  - **Transfer OTP disabled** once (a two-step change confirmed by a code sent to the business owner), so payouts run without someone typing a code each time ([Paystack: transfer approval](https://paystack.com/docs/v2/disbursements/transfers/transfer-approval)).
  - Each practitioner saved as a **transfer recipient** after their account name is verified.
- **Safeguards (because OTP is off):** a transfer approval URL on our API approves a transfer only if it matches a pending payout in our ledger; a daily payout limit with alerts; the Paystack secret key held only by the API and worker services and rotated when anyone with access leaves ([NFR-19](03-requirements.md#nfr-19)).
- **Caveats:**
  - **Hold length:** funds can stay in the balance as long as at least one transfer is made every 60 days; otherwise Paystack settles the balance to Wellora's bank ([Paystack blog](https://paystack.com/blog/product/transfers-in-ke)). Weekly practitioner payouts keep this met, so ~40-day holds from monthly billing are fine. That rule comes from a Kenya post, so confirm it applies in Nigeria ([Q-18](06-assumptions-risks-questions.md#q-18)).
  - **Cost:** ₦10–50 per transfer plus ₦50 stamp duty on ₦10,000 or more ([pricing](https://support.paystack.com/en/articles/2130370), [stamp duty](https://support.paystack.com/en/articles/7573314)), paid by Wellora.
  - **Accounting:** Wellora receives the full session price, not just its commission; check VAT and reporting with an accountant.
  - A transfer can't be pulled back; a refund after payout becomes an amount the practitioner owes, deducted from their next payout.

### DR-11: SMS provider
- **Context:** email alone misses clients who don't check it; session reminders and failed-charge notices need to reach a phone. Nigerian numbers on Do Not Disturb only get SMS through a transactional route.
- **Options:** Termii, Africa's Talking, Twilio, local bulk SMS resellers.
- **Decision (proposed, awaiting approval):** Termii for the MVP, behind an `SmsProvider` interface. Africa's Talking is the planned fallback; it isn't built for the MVP.
- **Rules:** SMS is opt-in and needs a verified phone number. No SMS names the practitioner, the service or anything about health; each one says only what happened and asks the person to open Wellora. Email and in-app notifications still go out, so a failed SMS never loses a notice.
- **Consequences:** a new sender ID and a phone number per user. A second adapter can be added without touching notification logic.

## Estimated running cost

Monthly, in USD. Assumptions: pilot = 15 practitioners, 150 sessions/month; 10x = 1,500 sessions/month.

| Item | Pilot | 10x | Notes |
| :---- | :---- | :---- | :---- |
| Railway Pro (web, API, Postgres) | $20–35 | $60–100 | $20 plan fee includes $20 usage |
| Daily video | $0–20 | ~$560 | 15,000 vs 150,000 participant-minutes; 10k free |
| Gmail SMTP | Depends on Google account | Depends on Google account | Quotas vary; set and monitor a conservative per-day attempt limit |
| Resend (proposed alternative) | $0 | $20 | Free until >100 emails/day; awaiting approval |
| Termii SMS | ~$5–10 | ~$50–80 | About 3 SMS per session at ~$0.011 each, plus verification codes ([A-45](06-assumptions-risks-questions.md#a-45)) |
| Railway Storage Buckets | ~$0 | $0–1 | A few GB at most |
| Railway Redis (jobs, cache) | ~$3–10 | ~$10–20 | Small instance plus a persistent volume; usage-priced |
| Practitioner payout transfers | ~₦60–100 per payout | same | ₦10–50 Paystack fee + ₦50 stamp duty on ₦10,000 or more; paid by Wellora |
| Sentry, PostHog | $0 | $0–30 | Free tiers |
| Domain | ~$2 | ~$2 | |
| OpenRouter + Gemini Embedding | ~$1–5 | ~$10–30 | Short texts; embedding at $0.15/1M tokens is negligible; language-model cost depends on the model chosen ([Q-14](06-assumptions-risks-questions.md#q-14)); per-user rate limit and monthly budget cap |
| **Total** | **≈ $30–75** | **≈ $660–760** | Paystack fees are per transaction, taken from revenue |

At 10x, video dominates cost: about $0.40 per session against session prices of roughly ₦20,000 (median reported, [A-3](06-assumptions-risks-questions.md#a-3)). That's affordable from commission, but it's the line to watch. Pricing is the section most likely to change; re-check before launch.

Next: [Requirements](03-requirements.md)
