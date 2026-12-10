# Overview

Status: Draft | Owner: SRHIN Creativity and Innovation team | Last updated: 8 December 2026

Source documents: [product requirements v1.3](../Wellora_Product_Requirements_Document.docx.md) and [gaps and suggestions](../gaps-and-suggestions.md). This PRD supersedes them for build purposes.

## Problem and opportunity

Mental health need in Nigeria far outstrips specialist supply. Estimates put the number of psychiatrists at roughly 150–350 for over 200 million people, about 0.1–0.16 per 100,000, and fewer than 10% of people with a mental health condition are estimated to get appropriate care ([A-1](06-assumptions-risks-questions.md#a-1)). Psychologists and occupational therapists help fill the gap, but people struggle to:

- know which practitioners are genuinely qualified
- find one who fits their need, language, schedule and budget
- book, pay and attend without friction or loss of privacy
- keep care going after the first session

Practitioners, for their part, need dependable scheduling, payment collection and a safe way to see and talk to clients remotely.

**Why now:** broadband penetration crossed 50% in late 2025 and data use rose about 35% in 2025 ([A-2](06-assumptions-risks-questions.md#a-2)), so video sessions are realistic for a large share of urban Nigerians. Several local platforms already prove people will pay for online therapy ([market](#market-and-competitors)), but trust in who is behind the screen is still the weak point.

## Target audience

| Segment | Pain | Current workaround | Evidence |
| :---- | :---- | :---- | :---- |
| Adults seeking care (primary), urban, smartphone users, first-time therapy clients | Don't know who to trust or what therapy costs; stigma makes privacy essential | Word of mouth, hospital clinics, Instagram therapists, existing apps | [A-1](06-assumptions-risks-questions.md#a-1), [A-3](06-assumptions-risks-questions.md#a-3) |
| Returning clients | Need continuity with one practitioner without rebooking each week | Ad-hoc WhatsApp arrangements with their therapist, paid by transfer | [A-4](06-assumptions-risks-questions.md#a-4) |
| Psychologists | Need clients, scheduling, payment collection and a credible platform | Private practice, hospital jobs, referrals, social media | Practitioner interviews needed ([Q-1](06-assumptions-risks-questions.md#q-1)) |
| Occupational therapists | Same as psychologists; few platforms list OT at all | Hospital and private practice | [A-6](06-assumptions-risks-questions.md#a-6) |
| Wellora admins and support | Must verify practitioners and resolve booking and refund issues with an audit trail | No tooling yet | Internal |

Adults only at launch; minors need separate consent and guardian design ([Q-5](06-assumptions-risks-questions.md#q-5)).

## Market and competitors

Prices are the platforms' own published figures where found ([A-3](06-assumptions-risks-questions.md#a-3)).

| Competitor | What they do well | Gaps Wellora can target | Pricing | Source |
| :---- | :---- | :---- | :---- | :---- |
| Mytherapist.ng | Largest dedicated Nigerian platform; per-session booking; "pay later" financing; announced recurring slots with discounts | Verification depth not visible; mixed therapist types | From ₦3,000 per session; therapist sets rate | [mytherapist.ng](https://mytherapist.ng/blog/how-to-book-a-therapy-session-online-nigeria) |
| Talk Space Counselling (talkspace.ng) | Premium positioning, packages | Expensive; counselling focus | ₦55,000 per 60 min | [talkspace.ng/pricing](https://www.talkspace.ng/pricing) |
| TherapyOngo (formerly Cloud Therapy NG) | Per-minute billing; full refund if a therapist doesn't show | Per-minute model can feel transactional | From ₦400/minute | [cloudtherapy.ng](https://cloudtherapy.ng/) |
| Blueroomcare | Video, voice, text and in-app messaging; HMO partnership (RelianceHMO) | Subscription plans rather than per-practitioner choice | Weekly plans (₦4,160/week Basic, unverified) | [TechCabal](https://techcabal.com/2022/06/20/blueroomcare-is-making-therapy-accessible-and-affordable-for-everyone/) |
| Nguvu Health | Text, audio and video therapy; free screening | Little public information | Not found | [Pulse](https://www.pulse.ng/story/best-mental-health-platforms-nigeria-2025071623035510968) |
| Substitutes: hospital clinics, private practices, free lines (for example MANI on WhatsApp) | Free or familiar | Waiting lists, stigma of attending in person, limited hours | Free to ₦80,000 per session (median ₦20,000 reported) | [A-3](06-assumptions-risks-questions.md#a-3) |

## Positioning and ship plan

**Differentiator:** every practitioner is invited and verified in-house against their regulator, and that verification is visible. Wellora also covers **psychology, occupational therapy and psychologist-led online testing** in one place, with honest prices, recurring care and private chat.

**MVP (pilot release):**
- Public site: services, pricing, privacy, crisis information
- Client: guided preferences, directory, profiles with ratings and reviews, single and recurring booking, payment (per session, or monthly for recurring), video sessions inside Wellora, text chat with voice notes, SMS reminders, refund requests, account controls
- Online testing: approved instruments taken on Wellora, psychologist scores and interprets, client receives a proof-of-completion certificate
- Optional AI recommendations: the client describes what's going on in a simple chat and gets suggested practitioners (planned right after pilot launch, [M12](05-delivery-plan.md#milestone-m12-ai-practitioner-recommendations))
- Practitioner portal: availability, bookings, chat, test scoring, earnings and withdrawals (money becomes withdrawable after each session's refund window closes)
- Admin console: invite and verify practitioners, manage bookings and refunds, audit log

**Out of the MVP:** see [non-goals](#non-goals).

**Launch path:** a closed pilot with a small verified cohort (proposed: 8–15 practitioners) in one or two cities, clients recruited through practitioners' own networks and partner organisations, then public launch once the pilot exit criteria below are met.

## Owner and brand

Wellora is administered by the **Slum and Rural Health Initiative (SRHIN)**, a Nigerian non-profit that works on health equity in underserved communities through advocacy, research and technology. Its mental health work includes the BraveHeart youth programme. Sources: [srhin.org](https://srhin.org/), [The Guardian on BraveHeart](https://guardian.ng/tag/srhin).

Brand constraints for the design (decided 2026-12-09):

- Wellora's palette is **green, blue and white**, taken from SRHIN's logo. Measured from the logo file: green `#009900`, blue `#0055AA`, black text, white background.
- SRHIN's green on white is about 3.8:1, so it works for large text, icons and fills but not for body text. Wellora needs a darker green for text. Blue on white is about 7.3:1 and works for text.
- The design system records the final tokens and contrast checks in `docs/design/design.md`.
- Where SRHIN is credited (footer, practitioner agreement, privacy policy as the controller), the text and logo use must be confirmed with SRHIN. Their logo is not used on Wellora until they approve.

## Groundwork

Settle these before or during the build. Each has an owner in [Open questions](06-assumptions-risks-questions.md#open-questions).

| ID | Item | Why | Status |
| :---- | :---- | :---- | :---- |
| GW-1 | Legal review under the Nigeria Data Protection Act 2023 and GAID 2025: lawful basis and consent for health data, privacy notice, data protection impact assessment, and cross-border transfer (hosting will be outside Nigeria) | Health data is sensitive personal data; transfers need adequacy or an approved instrument ([A-7](06-assumptions-risks-questions.md#a-7)) | Not started |
| GW-2 | NDPC registration as a data controller of major importance, if Wellora qualifies | Registration tiers and fees exist; health-sector placement unclear ([A-8](06-assumptions-risks-questions.md#a-8)) | Not started |
| GW-3 | Practitioner verification checklist per profession: occupational therapists via the Medical Rehabilitation Therapists Board (licence renews every 31 December); psychologists via the applicable register | OT licensing is clear ([A-6](06-assumptions-risks-questions.md#a-6)); the statutory route for psychologists is not ([A-5](06-assumptions-risks-questions.md#a-5)) | Not started |
| GW-4 | Clinical governance lead appointed; risk-escalation protocol written; crisis contacts verified | Launch blocker in the source PRD | Not started |
| GW-5 | Online test instruments approved, with licences. PHQ-9 and GAD-7 (English) are free to use ([A-9](06-assumptions-risks-questions.md#a-9)); others need licence checks | Licensing and validity | Not started |
| GW-6 | Paystack registered business account approved (business registration, KYC); manual payouts switched on and transfer OTP disabled for practitioner payouts ([DR-10](02-tech-stack.md#dr-10-practitioner-payouts)) | Needed before any live payment or payout | Not started |
| GW-7 | Video provider account and data-processing terms | Vendor assessment | Not started |
| GW-8 | Brand checks: trademark, CAC business name, domain for "Wellora" | From source PRD | Not started |
| GW-9 | Written refund policy, terms of service, practitioner agreement (commission, payouts, conduct) | Shown to users before payment | Draft rules exist in the source PRD |
| GW-10 | SMS sender ID registered with Termii and transactional (DND) route approved ([DR-11](02-tech-stack.md#dr-11-sms-provider)) | Needed before any SMS reaches a Nigerian number | Not started |

## Goals, non-goals, success metrics

### Goals

1. A client can go from first visit to a confirmed, paid session with a verified practitioner, and attend it, without help.
2. Clients can keep going with the same practitioner through recurring schedules and chat.
3. Only verified, current practitioners can ever be booked.
4. Money is correct: every payment, commission, refund and payout reconciles with the payment provider.
5. Sensitive data (chat, test responses, health details) is visible only to the people who need it.

### Non-goals

- Practitioner subscriptions and paid placement (dropped, not planned)
- Private check-ins (later, under discussion)
- Native mobile apps; the MVP is a responsive web app
- Images or files in chat (voice notes are in scope)
- Session recording
- Any AI that diagnoses, scores risk, gives treatment advice or acts as a support chatbot (AI is used only to recommend practitioners)
- Storing practitioner clinical notes
- Employer, campus and HMO sponsored access; group or couples sessions
- WhatsApp notifications (SMS is in scope)
- Minors as clients
- Emergency response: Wellora signposts crisis services, it doesn't provide them

### Success metrics

There's no baseline yet (new product). Targets are proposed for the **first 8 weeks of the pilot** and should be revisited with pilot data ([Q-8](06-assumptions-risks-questions.md#q-8)).

| Metric | Baseline | Target | Timeframe | How measured |
| :---- | :---- | :---- | :---- | :---- |
| Paid sessions completed (primary) | 0 | 150 | Pilot weeks 1–8 | Bookings in `completed` status |
| Booking conversion: profile view to paid booking | n/a | ≥ 8% | Pilot | Analytics funnel (no health data) |
| Attendance: completed / confirmed sessions | n/a | ≥ 85% | Pilot | Booking statuses; connection failures counted separately |
| Continuity: clients who book a second session within 21 days | n/a | ≥ 40% | Pilot | Bookings per client |
| Recurring adoption: share of active clients on a recurring schedule | n/a | ≥ 25% | Pilot | Schedules table |
| Time to confirmed care: median first visit to confirmed booking | n/a | ≤ 48 hours | Pilot | Event timestamps |
| Verified active practitioners | 0 | 8–15 | Pilot start | Admin console |

**Guardrails (must not get worse):** payment reconciliation errors = 0 unresolved after 48 hours; unverified or expired practitioners bookable = 0; data access incidents = 0; refund requests resolved within 5 working days ≥ 95%; safety escalations handled per protocol = 100%.

Next: [Tech Stack and Tools](02-tech-stack.md)
