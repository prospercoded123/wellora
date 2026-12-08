# Eunoia PRD: gaps and suggestions

Review notes on [Eunoia_Product_Requirements_Document.docx.md](Eunoia_Product_Requirements_Document.docx.md) (now v1.3). Story walkthrough: [user-story-ade-sarah.md](user-story-ade-sarah.md).

## 1. Resolved

| Item | Decision | PRD |
| :---- | :---- | :---- |
| Pricing | Per session and per test. Recurring schedules are charged monthly. | Section 6, journey 3, F-24, F-25, section 12 |
| Video | Daily, running inside Eunoia through its SDK (ready-made call screen embedded first, custom screen later). One private room per booking with expiring per-person tokens; attendance from webhooks; not recorded. No audio fallback. See prd/02-tech-stack.md DR-3. | Section 6, journey 4, F-07, sections 10, 17 |
| Refunds | Admins process refunds back to the original payment method under a published policy: full refund 24h+ before; none for late cancellation or no-show; full refund if the practitioner cancels; rebook or refund for platform faults; no refund once a test has started unless there's a fault. No wallet credits. | F-06, section 12 |
| Chat | Text-only, real time over WebSocket, open to a client and any practitioner they've booked. Use is up to them; no reply hours. History is kept while the account exists and deleted when the client deletes their account. | Journey 8, F-08, F-26, F-27, section 9 |
| Testing | Professional service on Eunoia's platform. Certificate is a PDF with name, "psychological assessment", date, psychologist and certificate ID; no test name or results. | Journey 7, F-18, section 9 |
| Recurring billing | Our worker charges the saved card (not Paystack Subscriptions, because monthly amounts vary and the practitioner split is confirmed only this way). Charged 3 days before each period's first session, with a notice 2 days before. Failed charge: notify immediately, pay-now link, at most 2 retries (24 h, 48 h), no retries for lost/stolen/closed cards; unpaid sessions can't be joined; after the last attempt the period's sessions are cancelled and the schedule paused. Pending charges, card changes, cancellation and disputes covered. | F-25; prd/03-requirements.md FR-20 to FR-22, FR-70 to FR-77 |
| Payments and payouts | Paystack (approved). Eunoia's commission is separated at payment. The practitioner's share is held per session: Upcoming → In refund window → Available → Paid out. Practitioners press Withdraw once their available balance passes an admin-set minimum, or turn on weekly auto-payout; admins set the refund window. Preferred route: Paystack manual payouts on each subaccount (needs a Manual Payout Account); fallback: Paystack Transfers. Three questions open with Paystack. | prd DR-10, FR-79 to FR-86, M13, Q-18 |
| Practitioner subscriptions | Dropped entirely; not planned. No paid placement. | Sections 4, 6, 12, 14, F-19, F-20, F-22 |
| Ratings and reviews | In the MVP. Clients rate 1–10 after a completed session; anonymous reviews; admin moderation; a weighted rating feeds ranking. | F-21, F-22, F-23; prd/03-requirements.md FR-57 to FR-62 |
| Check-ins | Later scope, under discussion. | Section 6, F-11 |
| AI recommendations | Client describes their problem in a simple chat; OpenRouter (language model, zero-retention routing) extracts needs, Gemini Embedding plus pgvector finds similar practitioners; ranked with ratings and availability. Planned right after pilot launch; needs consent and legal sign-off. | prd/03-requirements.md FR-63 to FR-69; prd DR-7, M12 |
| Clinical notes | Not stored by Eunoia in the MVP. Practitioners keep their own records. | Section 6 |
| Notifications | Email and in-app only. SMS/WhatsApp later. | Section 6, F-08 |

## 2. Still open (business inputs, not build decisions)

1. **Commission rate** and **client prices** per service.
2. **Paystack confirmation**: fees and supported payment methods.
3. **Daily**: account with card on file (needed for webhooks), vendor/privacy review, and the Lagos call-quality test (prd M5-T0).
4. **Clinical governance**: a named lead, approved tests, and the risk-escalation protocol (including risk disclosed in chat). These block launch under section 16.
5. **Launch scope**: cities, and whether launch is adults only (section 17).
