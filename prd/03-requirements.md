# Requirements

What the system must do (functional) and how well (non-functional). Each requirement is stated once here with its acceptance criteria; the [architecture](04-architecture.md) shows how it's met and the [delivery plan](05-delivery-plan.md) links tasks back to it. Built on the approved stack in [02-tech-stack.md](02-tech-stack.md).

## Functional requirements

Priority uses MoSCoW: **M** must, **S** should, **C** could, **W** won't (this release).

### Accounts and access

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-1"></a>FR-1 | Clients can sign up with email and password, choosing a preferred session language (default English; editable later), and must verify their email before booking. Sign-up requires ticking "I confirm I am 18 or older" and accepting the terms and privacy notice | M | Sign-up is refused without the age confirmation; the confirmation, terms version and time are stored; unverified users can browse but are blocked at checkout; verification link expires after 24 hours and can be resent |
| <a id="fr-2"></a>FR-2 | Users can sign in, sign out, and reset a forgotten password | M | Reset link expires in 1 hour and works once; all sessions end after a password change |
| <a id="fr-3"></a>FR-3 | Every user has exactly one role: client, practitioner or admin; each sees only their own area | M | A client calling a practitioner or admin endpoint gets 403; tested per endpoint |
| <a id="fr-4"></a>FR-4 | Admins must use two-factor authentication | M | Admin sign-in without a second factor is refused |
| <a id="fr-5"></a>FR-5 | Clients can update contact details and notification preferences | M | Changes take effect on the next notification |
| <a id="fr-6"></a>FR-6 | Clients can delete their account. Deletion removes profile, preferences, chat history and test responses; financial records are kept in anonymised form | M | Client is shown what will be deleted and must confirm; upcoming bookings must be cancelled first; after deletion the email can sign up again as a new account |

### Discovery

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-7"></a>FR-7 | Public pages explain services, how verification works, pricing, refund policy, privacy, and that Wellora isn't an emergency service | M | Crisis information is reachable in one tap from every page |
| <a id="fr-8"></a>FR-8 | Clients can set preferences (need, service, language, session times, budget); every question is skippable and editable | M | Directory works with zero preferences set |
| <a id="fr-9"></a>FR-9 | Directory lists only verified, active practitioners, filterable by service, specialty, language, availability and fee range | M | Filters combine; a suspended or expired practitioner never appears |
| <a id="fr-10"></a>FR-10 | Profile shows verified badge (set only by admins), credentials, session languages, specialties, services with fee and duration, next available slots, and cancellation terms | M | Practitioners can't edit the badge or credential fields |
| <a id="fr-11"></a>FR-11 | Results include only practitioners offering the selected service, ranked by a published score combining language match ([FR-78](03-requirements.md#fr-78)), preference match, rating ([FR-60](03-requirements.md#fr-60)) and soonest availability, with a plain-language "why this match" line per practitioner | M | Ranking explanation page exists; no paid placement |
| <a id="fr-91"></a>FR-91 | How saved preferences ([FR-8](03-requirements.md#fr-8)) are used. **Service** limits results to practitioners offering it ([FR-11](03-requirements.md#fr-11)). **Language** ranks and filters as in [FR-78](03-requirements.md#fr-78). **Need** is matched against practitioner specialties and raises rank. **Session times** raise the rank of practitioners with open slots then. **Budget** raises the rank of practitioners within the range and pre-fills the directory fee filter. When the guided questions end, the client is shown the top 3 ranked practitioners with a way to see more; the same three appear on the client home screen. Preferences are used only for this and are never shown to practitioners | M | Need, session times and budget never remove a practitioner from results on their own; skipped questions have no effect; fewer than 3 matches shows those there are |

#### Language matching

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-78"></a>FR-78 | Each practitioner lists the languages they can hold sessions in, chosen from a fixed list (English, Nigerian Pidgin, Yoruba, Igbo, Hausa to start). Practitioners who speak the client's preferred language rank first, with "Speaks Yoruba" (for example) in their match reason. Clients can switch on "only show practitioners who speak my language"; if that leaves no results, they're shown English-speaking practitioners with a note | M | Ranking tests: a language match always outranks a non-match with equal other scores; the strict filter never shows an empty page without the fallback |

### Ratings and reviews

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-57"></a>FR-57 | After a session with outcome "completed", the client can rate the practitioner from 1 to 5 stars and optionally write a review (up to 1,000 characters); one rating per completed booking, editable for 14 days | M | Clients without a completed session with that practitioner can't rate them; a second rating for the same booking is refused |
| <a id="fr-58"></a>FR-58 | Reviews are shown as "Verified client" with no name; before submitting, the client is warned not to include personal or health details | M | No client name, initials or photo appears on any review |
| <a id="fr-59"></a>FR-59 | Profiles show the average score with the scale (out of 5) and the number of ratings once a practitioner has at least 3 ratings; before that they show "New on Wellora" | M | Score and count match the stored ratings |
| <a id="fr-60"></a>FR-60 | The rating used in ranking is a weighted (Bayesian) average that pulls practitioners with few ratings toward the platform average, so a single 5-star rating doesn't outrank forty ratings averaging 4.5 | M | Unit tests on the formula; weights published on the ranking explanation page |
| <a id="fr-61"></a>FR-61 | Clients and practitioners can report a review; admins can hide review text that breaks the published review policy, with a recorded reason; numeric ratings are never edited, and are removed only when an admin confirms fraud, with a recorded reason | M | Every moderation action is in the audit log; the score never changes without a logged action |
| <a id="fr-62"></a>FR-62 | Clients get one prompt (in-app and email) to rate after each completed session | S | No more than one prompt per session |

### Booking and payment

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-12"></a>FR-12 | A client can book a single session or test in an open slot; the slot is held for 10 minutes during checkout | M | Two clients can never both confirm the same slot; an abandoned hold frees the slot after 10 minutes |
| <a id="fr-90"></a>FR-90 | When a client books a session or test, or sets up a recurring schedule ([FR-19](03-requirements.md#fr-19)), at a time that overlaps one of their own confirmed or held sessions with any practitioner, they are warned before paying and shown the clashing session. They can pick another time or continue anyway | S | The warning appears for any overlap, including partial ones and recurring dates; it never blocks the booking; no warning when there is no overlap |
| <a id="fr-13"></a>FR-13 | Before paying, the client sees time (in their timezone, labelled), total price, refund policy and consent | M | Booking can't proceed without consent ticked |
| <a id="fr-14"></a>FR-14 | Payments go through Paystack into Wellora's balance; at payment, Wellora's commission and the practitioner's share are recorded, and the share is held until it becomes available ([FR-79](03-requirements.md#fr-79)) | M | Every successful payment has a matching internal record with commission and practitioner share |
| <a id="fr-15"></a>FR-15 | A booking is confirmed only after payment is verified server-side; client and practitioner both get a confirmation | M | No booking ever shows "confirmed" without a verified payment |
| <a id="fr-16"></a>FR-16 | Clients can cancel or reschedule; refunds follow the published policy (24h+ full refund, under 24h none) | M | Policy outcome is shown before the client confirms the cancellation |
| <a id="fr-17"></a>FR-17 | Clients can request a refund with a reason; admins approve or decline with a recorded reason; approved refunds go back to the original payment method | M | Client sees request status; every decision is in the audit log |
| <a id="fr-18"></a>FR-18 | Clients receive a receipt for every charge and refund | M | Receipt shows amount, date, service, practitioner, reference |
| <a id="fr-19"></a>FR-19 | Clients can set a recurring schedule with one practitioner: one or more weekdays, each with its own time from that practitioner's available slots, repeating weekly or every two weeks | S | Only free times are offered; every chosen day has a time before the schedule can be saved; recurring slots are reserved and can't be booked by others |
| <a id="fr-20"></a>FR-20 | Recurring schedules are charged monthly to the saved card, **3 days before the first session of each billing period**, for all sessions in that period; each successful charge confirms those sessions and sends a receipt | S | Charge amount equals sessions in the period × locked price; the client agreed to amount, frequency and charge timing before the first charge; a session is never held while its period is unpaid |
| <a id="fr-21"></a>FR-21 | When a charge fails, the client is notified straight away (email and in-app) with a "pay now / update card" link, and the charge is retried **at most twice** (after 24 and 48 hours). Until it succeeds the schedule is "past due" and the period's sessions are "awaiting payment": they stay reserved but can't be joined. If the last retry fails, those sessions are cancelled, the slots released, the schedule paused, and both client and practitioner notified | S | Never more than 3 charge attempts per period; no session in an unpaid period can be joined; tested with a fixed clock |
| <a id="fr-22"></a>FR-22 | Clients can pause, resume, change the days, times or frequency of, or cancel a recurring schedule, or cancel one session in it. Changes apply from the next billing period and show the new amount before confirming; cancelling a single session follows [FR-16](03-requirements.md#fr-16) | S | No charge happens for a paused or cancelled schedule |
| <a id="fr-23"></a>FR-23 | Admins can see a daily reconciliation of payments, refunds and commissions against Paystack | M | Mismatches are flagged within 24 hours |

#### Recurring billing lifecycle

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-70"></a>FR-70 | 2 days before each charge, the client gets a notice with the amount, number of sessions, charge date, last 4 digits of the card, and a link to change or cancel | S | No charge is ever made without this notice having been sent |
| <a id="fr-71"></a>FR-71 | While a schedule is past due, the client can pay the outstanding amount at any time through checkout; this saves the card used as the new card for future charges and cancels any remaining retries | S | Paying clears the past-due state and confirms the period's sessions within 1 minute of payment confirmation |
| <a id="fr-72"></a>FR-72 | Clients can replace the saved card at any time; the new card is used from the next charge | S | Replacing a card never charges the client more than the outstanding or next amount |
| <a id="fr-73"></a>FR-73 | Declines that a retry can't fix (lost, stolen, closed or expired card, invalid authorization) aren't retried; the client is asked to update their card immediately. Declines a retry might fix (insufficient funds, bank unavailable, timeout) follow [FR-21](03-requirements.md#fr-21) | S | Each Paystack decline reason maps to "retry" or "don't retry" in a tested table |
| <a id="fr-74"></a>FR-74 | A charge that Paystack reports as pending isn't retried; it's confirmed or failed through the webhook or a verify call, and its sessions stay "awaiting payment" until it succeeds | S | No second charge is attempted while one is pending |
| <a id="fr-75"></a>FR-75 | Cancelling a schedule stops all future charges immediately. Sessions already paid for stay booked unless the client cancels them individually under [FR-16](03-requirements.md#fr-16); the practitioner is notified | S | No charge after cancellation |
| <a id="fr-76"></a>FR-76 | If a client disputes a recurring charge with their bank (chargeback), the schedule is frozen, no further charges are made, and an admin is notified | S | Dispute webhook freezes the schedule within 1 minute |
| <a id="fr-77"></a>FR-77 | Practitioners see whether each recurring client's upcoming sessions are confirmed or awaiting payment (never card details), and are notified when sessions are cancelled for non-payment | S | Practitioner view shows payment state per session |

### Video sessions

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-24"></a>FR-24 | Each confirmed booking gets its own private Daily room; client and practitioner join the call inside Wellora with personal tokens valid from 10 minutes before until 15 minutes after the scheduled end | M | A token used by anyone else, or outside the window, doesn't admit them |
| <a id="fr-25"></a>FR-25 | If a connection drops, either person can rejoin from the session page within the window | M | Rejoin works without contacting support |
| <a id="fr-26"></a>FR-26 | The system records who joined and when, and sets the session outcome automatically: completed, client no-show, practitioner no-show, or technical failure | M | Outcome set within 30 minutes of session end; unclear cases go to admin review |
| <a id="fr-27"></a>FR-27 | Practitioner no-shows and technical failures trigger the policy outcome (full refund or free rebook) without the client having to ask | S | Client notified with the options |
| <a id="fr-28"></a>FR-28 | Sessions are never recorded or transcribed | M | Recording and transcription are disabled at room level |

### Chat

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-29"></a>FR-29 | A client and a practitioner they have booked can exchange text messages. Chat opens once the first booking is paid and stays open after sessions end | M | No conversation exists without a paid booking (past or upcoming) between them |
| <a id="fr-87"></a>FR-87 | The practitioner can close a conversation at any time and reopen it later. While closed, neither person can send messages; both can still read the history. A new booking doesn't reopen it | M | Sends to a closed conversation are rejected by the API; the client sees that the chat is closed; each close and reopen is audited |
| <a id="fr-88"></a>FR-88 | Either person can record and send a voice note of up to 2 minutes (proposed) in an open conversation | M | Voice notes are stored in the private bucket, played only through short-lived links, never transcribed, and follow the same report and deletion rules as text |
| <a id="fr-30"></a>FR-30 | Messages appear for the other person within 2 seconds when both are online, and are delivered when an offline person returns | M | No message is lost or duplicated across reconnects |
| <a id="fr-31"></a>FR-31 | Chat permanently shows a "not for emergencies" notice with crisis contacts | M | Visible on every conversation screen |
| <a id="fr-32"></a>FR-32 | Either person can report a message or conversation to admins | S | Report creates an admin case; admins see only the reported messages |
| <a id="fr-33"></a>FR-33 | New-message notifications never include message content | M | Email and in-app alerts say only "You have a new message" |

### Online testing

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-34"></a>FR-34 | Admins approve which test instruments each psychologist may offer | S | A psychologist can't list an unapproved test |
| <a id="fr-35"></a>FR-35 | A client can book a test, read its purpose, fee and preparation, and give test-specific consent | S | Consent is stored with version and timestamp |
| <a id="fr-36"></a>FR-36 | The client takes the test on Wellora within an open window; answers save as they go and the test can be resumed | S | Closing the browser loses no answers |
| <a id="fr-37"></a>FR-37 | Scores are calculated automatically but visible only to the psychologist; the client never sees a raw score | S | Client API never returns scores |
| <a id="fr-38"></a>FR-38 | Retired: automatic detection of risk answers in tests, with crisis contacts and psychologist alerts, is removed from this release. There is no agreed owner to set, mark and review the risk rules. The psychologist reviews all answers when interpreting results | — | — |
| <a id="fr-39"></a>FR-39 | The psychologist marks the test complete after explaining results (in a session or chat); the client then gets a downloadable certificate: name, "psychological assessment", date, psychologist, certificate ID; no test name or results | S | Certificate ID is unique |

### Practitioner portal

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-40"></a>FR-40 | Practitioners edit bio, session languages (from a fixed list), specialties, and services with fee and duration (within admin-set fee ranges) | M | Credential fields are read-only to them |
| <a id="fr-41"></a>FR-41 | Practitioners set weekly availability and one-off blocks | M | Blocking a booked slot asks for confirmation and triggers a full refund to the client |
| <a id="fr-42"></a>FR-42 | Practitioners see upcoming and past bookings and recurring clients | M | |
| <a id="fr-43"></a>FR-43 | Practitioners add bank details once; the account name is verified through Paystack and saved as a Paystack transfer recipient | M | Unverifiable accounts are rejected; practitioner can't be published without a payout account |
| <a id="fr-44"></a>FR-44 | Retired: earnings detail is now covered by [FR-81](03-requirements.md#fr-81) | — | — |

### Practitioner earnings and payouts

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-79"></a>FR-79 | Each paid session's practitioner share (price minus commission) moves through four stages: **Upcoming** (paid, session not yet held), **In refund window** (session completed, refunds still allowed), **Available** (window closed, withdrawable), **Paid out**. A share refunded before payout is marked **Reversed** | M | Every share is in exactly one stage; stage totals reconcile with Paystack daily |
| <a id="fr-80"></a>FR-80 | Admins set the refund window (days after a completed session; **allowed range 1 to 7 days**, proposed default 3) and the minimum payout (proposed default ₦5,000). Changes apply only to sessions completed after the change and are audited | M | Values outside 1 to 7 days are rejected; settings change logged with old and new values; existing shares keep the window they started with |
| <a id="fr-81"></a>FR-81 | The practitioner earnings page shows totals per stage, each session's share with days left in its refund window, and payout history with status | M | Totals match the ledger; a share shows "2 days left" when 2 days remain |
| <a id="fr-82"></a>FR-82 | Practitioners can press **Withdraw** when their available balance is at least the minimum; it pays out the whole available balance by Paystack Transfer. Only one payout can be in progress at a time | M | Withdraw is disabled below the minimum or while a payout is in progress; a double click creates one payout |
| <a id="fr-83"></a>FR-83 | Practitioners can turn on a weekly auto-payout that withdraws their available balance on a set day if it's at least the minimum | S | Auto-payout uses the same rules as a manual withdrawal |
| <a id="fr-84"></a>FR-84 | Post-session refund requests (technical failure, complaint) must be made within the refund window. A refund approved while a share is Upcoming or In refund window reverses that share. An admin exception after payout records the amount as owed by the practitioner and deducts it from their next payout | M | No clawback needed for refunds inside the window; owed amounts show on the earnings page |
| <a id="fr-85"></a>FR-85 | If a payout fails (e.g. the bank rejects it), the amount returns to Available, the practitioner is asked to check their bank details, and admins are alerted | M | Failed payout restores the balance exactly once |
| <a id="fr-86"></a>FR-86 | A session whose outcome is "needs review", or with an open refund request, stays In refund window until resolved | M | Release job skips shares with open reviews or requests |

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
| <a id="fr-52"></a>FR-52 | Email and in-app notifications (and SMS where [FR-89](#fr-89) applies) for: verification, booking confirmation, reminders (24 hours and 1 hour before), cancellations, receipts, refunds, failed charges, new messages, licence expiry | M | No notification contains health details or message content |
| <a id="fr-89"></a>FR-89 | Users can add a phone number, verify it with a one-time code, and opt in to SMS for booking confirmations, reminders (1 hour before), cancellations and failed charges | M | SMS never names the practitioner, the service or any health detail; turning SMS off takes effect on the next message; if SMS fails, email and in-app still arrive |

### AI recommendations

Planned right after pilot launch ([M12](05-delivery-plan.md#milestone-m12-ai-practitioner-recommendations)). Browsing without AI always remains available.

| ID | Requirement | Priority | Acceptance criteria |
| :---- | :---- | :---- | :---- |
| <a id="fr-63"></a>FR-63 | A client can describe what's going on in their own words in a simple chat-style screen and receive recommended practitioners | S | The screen is optional and always offers "browse instead" |
| <a id="fr-64"></a>FR-64 | Before any text is sent to an AI service, the client gives explicit consent that names what is sent and to whom; without consent the screen isn't available | M (if AI ships) | Consent stored with version and time; withdrawing it disables the feature for that client |
| <a id="fr-65"></a>FR-65 | Every description is checked for signs of crisis before matching; if found, crisis contacts are shown immediately and the screen doesn't present recommendations as urgent help | M (if AI ships) | Tested with a governance-approved set of crisis and non-crisis examples |
| <a id="fr-66"></a>FR-66 | The AI turns the description into needs from a fixed list (concerns, service, language, format) plus a short neutral summary; the client sees these and can edit them before results. The AI never diagnoses, gives advice or scores urgency | S | Output always matches the schema; anything outside the fixed list is rejected |
| <a id="fr-67"></a>FR-67 | Results show 3 to 5 practitioners ranked by a combination of language match, meaning-based similarity to their profiles, needs match, weighted rating ([FR-60](03-requirements.md#fr-60)) and availability, each with a plain-language reason and a link to the full directory | S | Ranking reproducible from stored inputs; reasons reference only profile facts |
| <a id="fr-68"></a>FR-68 | The raw description is not stored after matching unless the client saves it to their preferences; AI calls use only providers that don't keep or train on the data | M (if AI ships) | Database check shows no raw text after a match; every OpenRouter call carries the zero-retention settings; Gemini runs on the paid tier |
| <a id="fr-69"></a>FR-69 | Admins can switch AI recommendations off instantly; each recommendation records model and prompt versions (not the raw text); clients can report a bad recommendation | S | Kill switch takes effect within 1 minute; reports appear in the admin queue |

### Won't (this release)

| ID | Requirement | Note |
| :---- | :---- | :---- |
| <a id="fr-53"></a>FR-53 | Practitioner subscriptions and sponsored placement | Dropped; not planned |
| <a id="fr-54"></a>FR-54 | Client ratings and reviews | Retired: now in scope as [FR-57](03-requirements.md#fr-57) to [FR-62](03-requirements.md#fr-62) |
| <a id="fr-55"></a>FR-55 | Private client check-ins | Later |
| <a id="fr-56"></a>FR-56 | WhatsApp notifications; images and files in chat | Later (SMS is now [FR-89](#fr-89), voice notes [FR-88](#fr-88)) |

## Non-functional requirements

| ID | Category | Requirement | How verified |
| :---- | :---- | :---- | :---- |
| <a id="nfr-1"></a>NFR-1 | Performance | Public pages: Largest Contentful Paint ≤ 2.5 s on a mid-range Android phone over simulated "Fast 3G"; initial JavaScript ≤ 200 KB gzipped | Lighthouse CI on every merge |
| <a id="nfr-2"></a>NFR-2 | Performance | API p95 latency ≤ 500 ms for reads, ≤ 1 s for writes (excluding Paystack/Daily calls) at 50 concurrent users | Load test (k6) |
| <a id="nfr-3"></a>NFR-3 | Real-time | Chat delivery p95 ≤ 2 s between two online users | Load test with 200 concurrent sockets |
| <a id="nfr-4"></a>NFR-4 | Availability | 99.5% monthly uptime for web and API (≈ 3.6 hours downtime/month) | Uptime monitor |
| <a id="nfr-5"></a>NFR-5 | Security | TLS everywhere; data encrypted at rest (Railway Postgres; file storage assumed encrypted during the beta and encrypted on Google Cloud Storage from public launch, [DR-8](02-tech-stack.md#dr-8-file-storage)); Firebase Authentication manages credentials; the application does not store passwords; secrets only in environment variables | Security review checklist |
| <a id="nfr-6"></a>NFR-6 | Security | Configure and verify Firebase Authentication's sign-in abuse protections; apply API rate limits per user and per IP, including profile synchronization and token-backed routes | Automated tests and Firebase project configuration review |
| <a id="nfr-7"></a>NFR-7 | Access control | Every request checks role and resource ownership; IDs are UUIDs | Automated cross-account access tests for every resource |
| <a id="nfr-8"></a>NFR-8 | Privacy | Chat content (including voice notes), test answers, scores and preference text never go to logs, analytics, Sentry, email, SMS or push notifications | Log/analytics redaction tests; review of event schemas |
| <a id="nfr-9"></a>NFR-9 | Privacy | Data minimisation: no date of birth, address or diagnosis collected beyond what a feature needs | Data inventory review |
| <a id="nfr-10"></a>NFR-10 | Retention | Chat (text and voice notes) and test data deleted on account deletion within 7 days; anonymised financial records kept 6 years (to confirm with legal, [Q-11](06-assumptions-risks-questions.md#q-11)); audit logs kept 2 years | Deletion job test |
| <a id="nfr-11"></a>NFR-11 | Backups | Daily database backups kept 14 days; recovery point ≤ 24 h, recovery time ≤ 4 h; a restore is tested before launch | Restore drill |
| <a id="nfr-12"></a>NFR-12 | Accessibility | WCAG 2.1 AA for client and practitioner flows; usable at 320 px width | axe automated checks + manual screen-reader pass |
| <a id="nfr-13"></a>NFR-13 | Compatibility | Works on the last 2 years of Chrome, Safari, Samsung Internet and Firefox; Android 9+ and iOS 15+ | Device test matrix |
| <a id="nfr-14"></a>NFR-14 | Localisation | Times stored in UTC, shown in the user's timezone with label (default WAT); money stored as integer kobo, shown as ₦ | Unit tests |
| <a id="nfr-15"></a>NFR-15 | Observability | Errors to Sentry with user ID only (no names or content); structured logs; alerts for webhook failures, job failures and payment mismatches | Alert test |
| <a id="nfr-16"></a>NFR-16 | Compliance | NDPA 2023/GAID 2025 obligations from the legal review are met before real client data is collected ([GW-1](01-overview.md#groundwork)) | Legal sign-off |
| <a id="nfr-17"></a>NFR-17 | Scalability | Handles 10x pilot load (1,500 sessions/month, ~500 concurrent chat connections) with no redesign; scaling beyond one API instance needs only the Socket.IO Redis adapter | Load test at 10x |
| <a id="nfr-18"></a>NFR-18 | AI performance | Recommendations return within 6 s at p95; if an AI service fails or takes over 10 s, the client is shown filter-based results instead | Load test with mocked slow and failing providers |
| <a id="nfr-19"></a>NFR-19 | Payout security | Transfers run with OTP disabled only alongside a transfer approval URL that approves a transfer only when it matches a pending payout in the ledger; total payouts per day are capped (admin-set) with an alert; the Paystack secret key is held only by the API and worker services | Tests: unknown transfer refused by the approval URL; limit blocks the next payout; key absent from web app build |

## Use case diagram

```mermaid
flowchart LR
  Client(["Client"])
  Prac(["Practitioner"])
  Psy(["Psychologist"])
  Admin(["Admin"])
  Paystack(["Paystack"])
  Daily(["Daily"])

  subgraph Wellora["Wellora system"]
    UC1(("Manage account FR-1 to FR-6"))
    UC2(("Browse and match FR-7 to FR-11, FR-78, FR-91"))
    UC3(("Book and pay FR-12 to FR-18, FR-90"))
    UC4(("Recurring schedule and billing FR-19 to FR-22, FR-70 to FR-77"))
    UC5(("Attend video session FR-24 to FR-28"))
    UC6(("Chat FR-29 to FR-33, FR-87, FR-88"))
    UC7(("Take online test FR-35 to FR-36"))
    UC8(("Score and certify test FR-37, FR-39"))
    UC9(("Manage profile, availability, payout account FR-40 to FR-43"))
    UC10(("Invite and verify practitioners FR-45 to FR-49"))
    UC11(("Manage bookings, refunds, reconciliation FR-17, FR-23, FR-50"))
    UC12(("Approve test instruments FR-34"))
    UC13(("Audit and notifications FR-51, FR-52"))
    UC18(("View earnings and withdraw FR-79, FR-81 to FR-86"))
    UC19(("Set refund window and minimum payout FR-80"))
    UC14(("Rate and review FR-57 to FR-62"))
    UC15(("Moderate reviews FR-61"))
    UC16(("Describe needs and get recommendations FR-63 to FR-68"))
    UC17(("Switch off and review AI FR-69"))
  end

  Client --- UC1
  Client --- UC2
  Client --- UC3
  Client --- UC4
  Client --- UC5
  Client --- UC6
  Client --- UC7
  Client --- UC14
  Client --- UC16
  Prac --- UC1
  Prac --- UC5
  Prac --- UC6
  Prac --- UC9
  Prac --- UC18
  Psy --- UC8
  Psy --- UC9
  Admin --- UC10
  Admin --- UC11
  Admin --- UC12
  Admin --- UC13
  Admin --- UC15
  Admin --- UC17
  Admin --- UC19
  UC3 --- Paystack
  UC4 --- Paystack
  UC11 --- Paystack
  UC5 --- Daily
```

Every FR from FR-1 to FR-52 and FR-57 to FR-91 maps to a use case above; FR-53 to FR-56 are out of scope or retired.

Next: [Architecture](04-architecture.md)
