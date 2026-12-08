# Tech Stack and Tools

Approved by user: **yes, 8 December 2026** (core stack, Paystack, Daily, phased scope) | Prices checked: 8 December 2026

**Constraints that shape every choice:** a small team (2–4 developers), TypeScript end to end, a pilot-ready MVP in about 2–3 months, and under $100/month for infrastructure at pilot scale. So the stack favours managed services, one language, one hosting platform and free tiers, without locking sensitive data into vendors we can't leave.

## Core stack

| Layer | Recommendation | Why | Alternatives considered |
| :---- | :---- | :---- | :---- |
| Monorepo | pnpm workspaces + Turborepo: `apps/web`, `apps/api`, `packages/shared` (types, validation schemas) | Shared types between web and API stop schema drift | Single Next.js app (rejected: WebSockets and background jobs fit badly in a serverless Next.js app) |
| Web app | Next.js (App Router), React, Tailwind CSS, shadcn/ui | Fast to build responsive UI; server rendering keeps public pages fast on weak connections | Remix, Vite + React SPA |
| API | Node.js with Fastify, Zod validation, REST + Socket.IO for chat | Lightweight, fast, first-class TypeScript; one long-running process can hold WebSockets | NestJS (more structure, slower to start); Express (older, slower) |
| Real-time chat | Socket.IO on the API server, Postgres as the message store | No per-message vendor fees, data stays in our database, simple to scale to the pilot | Ably (free 6M messages/month, but chat content passes through a third party), Supabase Realtime |
| Database | PostgreSQL 16 on Railway, Drizzle ORM | Relational data (bookings, payments, ledger) needs transactions; same region and bill as the app | Neon (good free tier, separate vendor), Supabase |
| Background jobs | pg-boss (job queue in Postgres) | Reminders, monthly charges, retries and expiry checks with no extra Redis service | BullMQ + Redis (another service to run and pay for) |
| Auth | Better Auth (open source, runs in our API, stores users in our Postgres) | No per-user fees; roles (client, practitioner, admin); 2FA for admins; user data stays in our database | Clerk (free to 50k users, but identity data held by a US vendor; MFA needs the $25 Pro plan) |
| File storage | Cloudflare R2 (S3-compatible), private buckets, short-lived signed URLs | Free 10 GB and free egress; holds practitioner documents and certificates | AWS S3, Railway volumes |
| PDF certificates | `@react-pdf/renderer` in the API | Generates certificate PDFs in code, no service | A PDF API service |
| Hosting | Railway Pro, EU West (Amsterdam) region: web, API and Postgres | One platform for all services, team seats included, closest region to Nigeria | Vercel Pro for web + Railway for API (two platforms); Fly.io; Render |
| Errors and logs | Sentry (free tier) + Railway logs | Error alerts with stack traces | Better Stack, Axiom |
| Product analytics | PostHog Cloud EU (free tier), configured to never capture health or chat content | Funnel metrics from [01-overview](01-overview.md#success-metrics) | Plausible (no funnels), none |

## External services and integrations

### Video sessions ([DR-3](#dr-3-video-provider))

Sessions run **inside Eunoia** using the provider's SDK. Phase 1 embeds the provider's ready-made call screen; phase 2 (optional) replaces it with our own call screen.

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
| **Paystack (recommended)** | Local cards 1.5% + ₦100, capped at ₦2,000 (₦100 waived under ₦2,500); international 3.9% + ₦100; no monthly fee | Split payments via subaccounts (commission taken automatically, practitioner settled directly); reusable card authorization for monthly charges; refunds API | Split-payment pricing and settlement timing to confirm with Paystack ([A-12](06-assumptions-risks-questions.md#a-12)); card is the only reusable method (bank direct debit is a separate mandate flow) | [pricing](https://support.paystack.com/hc/en-us/articles/360009881920), [split payments](https://paystack.com/docs/payments/split-payments), [recurring](https://paystack.com/docs/payments/recurring-charges) |
| Flutterwave | Reported 2% local (1.4% + 0.6% platform fee); sources disagree on a ₦2,000 cap | Subaccounts and recurring exist | Pricing conflicting across sources ([A-13](06-assumptions-risks-questions.md#a-13)); generally higher than Paystack locally | [comparison](https://kolonell.com/en/blog/paystack-vs-flutterwave-pricing-nigeria-2026) |

### Other services

| Service | Purpose | Pricing (checked 8 Dec 2026) | Limits | Caveats | Source |
| :---- | :---- | :---- | :---- | :---- | :---- |
| Resend | Transactional email (verification, receipts, reminders) | Free 3,000/month, max 100/day; $20/month for 50,000 | 100/day cap on free | Upgrade when daily reminders approach 100 ([A-14](06-assumptions-risks-questions.md#a-14)); alternative Postmark $15/month for 10,000 | [comparison](https://dev.to/devtoolpicks/resend-vs-postmark-vs-mailgun-for-solo-developers-in-2026-5gfl) |
| Cloudflare R2 | Practitioner documents, certificates | Free 10 GB-month, 1M writes, 10M reads; no egress fees | — | Store objects private; signed URLs only | [R2 pricing](https://developers.cloudflare.com/r2/pricing/) |
| Railway | Hosting web, API, Postgres | Pro $20/month per workspace incl. $20 usage credit; RAM about $10/GB-month, CPU about $20/vCPU-month | Regions: US West, US East, EU West (Amsterdam), Singapore | No African region ([A-15](06-assumptions-risks-questions.md#a-15)) | [plans](https://docs.railway.com/pricing/plans), [regions](https://docs.railway.com/deployments/regions) |
| Sentry | Error tracking | Free developer tier | Event quota on free tier | Free tier limits not re-verified ([A-16](06-assumptions-risks-questions.md#a-16)) | sentry.io/pricing |
| PostHog | Product analytics | Free tier, EU cloud | Monthly event quota | Must exclude sensitive fields; free-tier limits not re-verified ([A-16](06-assumptions-risks-questions.md#a-16)) | posthog.com/pricing |

## Decision records

Status: all records **approved** by the user on 8 December 2026.

### DR-1: TypeScript monorepo with a separate API service
- **Context:** chat needs long-lived WebSocket connections and monthly billing needs scheduled jobs. Both fit poorly in serverless functions.
- **Options:** single Next.js app; Next.js web + Fastify API; NestJS API.
- **Decision (approved):** Next.js web + Fastify API + shared package, in one repo.
- **Consequences:** two deployable services instead of one, but each is simple. The web app calls the API; it never touches the database directly.

### DR-2: Self-hosted chat on Socket.IO
- **Context:** text-only chat between a client and their booked practitioner; history kept until the client deletes their account.
- **Options:** Socket.IO on our API; Ably; Pusher (free tier: 100 concurrent connections).
- **Decision (approved):** Socket.IO, messages stored in Postgres.
- **Consequences:** no vendor sees chat content and no per-message cost. We own reconnection and delivery logic (Socket.IO handles most of it). Running more than one API instance later needs a Socket.IO adapter (Postgres or Redis).

### DR-3: Video provider
- **Context:** video runs inside Eunoia through an SDK; a private room per booking; attendance data for automatic outcomes; budget under $100/month.
- **Options:** Daily, Whereby, Zoom (see table above).
- **Decision (approved):** Daily. Webhooks (needed for attendance) require a card on file (pay-as-you-go plan). Its free tier covers about 100 sessions a month (pilot cost ≈ $20/month), it has a ready-made call screen we can embed in Eunoia on day one and a React SDK for a custom screen later, its expiring per-person tokens directly meet the "only the booked client and practitioner" rule, and its webhooks give attendance for automatic session outcomes.
- **Consequences:** room creation sits behind a `VideoProvider` interface so we can switch to Whereby or Zoom without touching booking logic.

### DR-4: Payment provider
- **Context:** per-session, per-test and monthly recurring card payments in naira; automatic commission; admin-processed refunds.
- **Options:** Paystack, Flutterwave.
- **Decision (approved):** Paystack, using split payments (practitioner subaccounts, Eunoia's commission as a percentage) and charge-authorization for monthly charges, with our own scheduler controlling when they run.
- **Consequences:** no payout system to build. We store only Paystack authorization codes, never card data. A `PaymentProvider` interface keeps Flutterwave possible later.

### DR-5: Auth inside our own system
- **Context:** identity and health-adjacent data should stay in our database; budget is tight.
- **Options:** Better Auth; Clerk; Supabase Auth.
- **Decision (approved):** Better Auth with email + password and email verification; 2FA mandatory for admins.
- **Consequences:** we run auth ourselves (security patches, rate limiting). No per-user cost.

### DR-6: One hosting platform in the EU
- **Context:** no mainstream PaaS has an African region; NDPA cross-border transfer rules apply.
- **Options:** Railway (Amsterdam); Vercel + Railway; Fly.io; AWS Cape Town (most complex).
- **Decision (approved):** Railway Pro, EU West (Amsterdam), for web, API and Postgres.
- **Consequences:** one bill and dashboard. Hosting outside Nigeria must be cleared in the legal review ([GW-1](01-overview.md#groundwork), [R-2](06-assumptions-risks-questions.md#r-2)).

## Estimated running cost

Monthly, in USD. Assumptions: pilot = 15 practitioners, 150 sessions/month; 10x = 1,500 sessions/month.

| Item | Pilot | 10x | Notes |
| :---- | :---- | :---- | :---- |
| Railway Pro (web, API, Postgres) | $20–35 | $60–100 | $20 plan fee includes $20 usage |
| Daily video | $0–20 | ~$560 | 15,000 vs 150,000 participant-minutes; 10k free |
| Resend | $0 | $20 | Free until >100 emails/day |
| Cloudflare R2 | $0 | $0–2 | Under 10 GB |
| Sentry, PostHog | $0 | $0–30 | Free tiers |
| Domain | ~$2 | ~$2 | |
| **Total** | **≈ $25–60** | **≈ $640–710** | Paystack fees are per transaction, taken from revenue |

At 10x, video dominates cost: about $0.40 per session against session prices of roughly ₦20,000 (median reported, [A-3](06-assumptions-risks-questions.md#a-3)). That's affordable from commission, but it's the line to watch. Pricing is the section most likely to change; re-check before launch.

Next: [Requirements](03-requirements.md)
