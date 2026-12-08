# Eunoia PRD: gaps and suggestions

Review notes on [Eunoia_Product_Requirements_Document.docx.md](Eunoia_Product_Requirements_Document.docx.md) (now v1.2). Story walkthrough: [user-story-ade-sarah.md](user-story-ade-sarah.md).

## 1. Resolved

Decisions applied to the PRD in v1.2.

| Item | Decision | PRD changes |
| :---- | :---- | :---- |
| Pricing | Per service. Single bookings and tests are paid per booking. Clients can set a recurring schedule on a calendar and are charged monthly for it. | Section 6, journey 3, F-24, F-25, section 12 |
| Video | Third-party provider, proposed Zoom. A unique, access-controlled meeting per booking; not recorded by default. No audio fallback. | Section 6, journey 4, F-07, sections 10, 11, 15, 17 |
| Refunds | Admins review and process refunds. The platform publishes a clear refund policy, shown before payment. | F-05, F-06, sections 12, 16, 17 |
| Chat | In-app text chat between a client and their booked practitioner, real time over WebSocket. Text only; voice, images and files moved to later scope. | Section 6, journeys 5 and 8, F-09, F-26, F-27, sections 9, 10 |
| Testing | A professional service delivered through Eunoia's platform. The client gets a proof-of-completion certificate. | Section 6, journey 7, F-18, section 9, glossary |

## 2. Still open

1. **Practitioner subscriptions to v2** (proposed). Not yet applied; F-19, F-20 and the Premium wording are still in the PRD. Reasoning: few practitioners at launch, so paid placement means little, and practitioners will only pay once they've seen bookings.
2. **Refund policy wording.** Admins handle refunds, but the rules still need writing. Suggested starting point:
   - Client cancels 24h+ before: full refund or credit
   - Client cancels late or doesn't show: no refund
   - Practitioner cancels or doesn't show: full refund
   - Platform or connection failure: free rebook or refund
   - Test already started: no refund unless a technical fault
3. **Eunoia's cut is undefined.** Decide the commission per session and how often practitioners are paid. If subscriptions move to v2, this is Eunoia's main income.
4. **Check-ins and ratings conflict between sections.** They're in the MVP scope (section 6) but marked P1 and placed in phase 2 of the roadmap.

## 3. New gaps (found in the v1.2 review)

**Recurring schedules and monthly billing**
- Is the month charged in advance? How is a schedule that starts mid-month charged?
- If the client cancels one session in a paid month, do they get a credit or a refund?
- What happens to a recurring schedule when the practitioner is away, or is suspended (F-15 hides suspended practitioners from booking)?
- After how many failed charges are sessions released?

**Zoom**
- If meetings are hosted on Eunoia's Zoom account, each licensed host can run only one meeting at a time, so the number of licences limits how many sessions can run at once. The alternative is practitioners hosting on their own Zoom accounts, which gives Eunoia less control over privacy settings.
- Zoom opens outside the Eunoia app unless we use Zoom's embedded SDK. Decide which.

**Chat**
- When does chat open and close? Before the first session? How long after the last booking?
- Messaging between sessions is extra work for practitioners. Is it included in the session price, limited, or paid?
- What happens to chat history when a client deletes their account (F-08)?

**Testing certificate**
- Who is the certificate for? If clients will show it to an employer or school, it reveals they took a psychological test. They need to be told that, and it may need a way for others to verify it (for example a QR code).

**Other**
- **Practitioner clinical notes.** Practitioners usually must keep records of sessions, but the PRD has no notes feature for them. Decide whether Eunoia stores clinical notes or practitioners keep their own.
- **Wallet credits** appear in F-06 but are never defined: how they're earned, used and whether they expire.
- **Notification channels** aren't specified. Decide between email, SMS, WhatsApp and in-app, keeping lock-screen privacy (F-08) in mind.
