# Refund policy (page)

## On the page

Route: `/refunds`. Built from `frontend/src/data/policies/refundPolicy.ts`; keep the two in step.

### Title

Eyebrow: Policies
Heading: Refund policy
Meta: Last updated 11 December 2026

### In short

The approved summary from `01-plain-summaries.md`, with {working_days} = 5.

### At a glance

| Situation | What happens |
|---|---|
| You cancel 24 hours or more before | Full refund |
| You cancel less than 24 hours before | No refund |
| You reschedule 24 hours or more before | Free |
| You reschedule less than 24 hours before | Counts as a cancellation |
| You don't join your session | No refund |
| Your practitioner doesn't join | Full refund or free rebooking |
| A technical fault cuts your session short | Full refund or free rebooking |
| Your practitioner cancels or leaves Wellora | Full refund |

### Sections

1. **Who this policy covers.** This policy applies to payments you make on Wellora for video sessions, including sessions paid for through a monthly plan. It forms part of our Terms of service. Where the two differ on refunds, this policy applies.
2. **Words we use.** Session: a video session you have booked and paid for with a practitioner on Wellora. Start time: the time shown on your booking, in your timezone. Total: everything you paid for the session, including the service fee. Refund window: the 3 days after a session ends; requests about a session that has already happened must reach us within this window. Card you paid with: the card used for the payment; we refund to this card only.
3. **Cancelling a session.** You can cancel any upcoming session from Your sessions. Before you confirm, we show you whether you will get a refund and how much. Cancel 24 hours or more before the start time and we refund the total in full. Cancel less than 24 hours before and there is no refund. Your practitioner has kept that time for you. We count the 24 hours back from the start time. A session at 4:00 pm on Thursday can be cancelled with a full refund until 4:00 pm on Wednesday.
4. **Rescheduling.** You can move a session to another free time with the same practitioner. Rescheduling 24 hours or more before the start time is free. Less than 24 hours before, it counts as a cancellation and there is no refund.
5. **When something goes wrong.** You don't have to ask in these cases. We check every session after it ends and contact you with your options. Your practitioner doesn't join: if only you joined, you can choose a full refund or a free rebooking. A technical fault: if you and your practitioner were together for less than 10 minutes because the connection failed, you can choose a full refund or a free rebooking. For anything else that went wrong in a session, ask for a refund within the refund window. A person on our team will look at it.
6. **If you miss your session.** If your practitioner joined and you didn't, there is no refund. If something outside your control stopped you, ask for a refund within the refund window and tell us what happened. We'll consider it.
7. **Monthly plans.** With a monthly plan, we charge your card once a month, 3 days before the first session of that month. Cancelling the plan stops future charges straight away. Sessions you have already paid for stay booked. To get money back for one of them, cancel it 24 hours or more before its start time. While a plan is paused, we charge nothing.
8. **If your practitioner cancels or leaves Wellora.** If your practitioner cancels a session, or stops practising on Wellora, we refund every affected session in full. You don't need to ask. We'll also help you find someone else if you want to.
9. **How to ask for a refund.** (1) Open the session in Your sessions and choose Ask for a refund. (2) Tell us what happened. Please don't include health details or what was said in your session. (3) A person on our team reads every request. We reply within 5 working days with our decision and the reason for it. You can follow your request in Your sessions. It shows as Under review, Approved or Declined.
10. **How you get your money back.** Approved refunds go back to the card you paid with, through our payment provider. We start the refund on the day we approve it. Most banks show it within 5 to 10 working days. We email you a receipt with the amount, date and reference. We can't refund to a different card, a bank account or in cash.
11. **Changes to this policy.** We may update this policy. If we do, we will email you before the change takes effect. A session follows the policy in place when you paid for it.

### Contact

Heading: Questions about a refund?
Body: Our team can help with a booking, a payment or a request you have already sent.
Button: Go to Help

## Notes (not shown)

- Job: Tell a careful, nervous client exactly when they get money back, before they pay. Plain answer first, formal detail after.
- Register: formal and precise (language skill, policy pages), plain words, no Pidgin.
- Shows when: linked from the booking refund note, the cancel dialog and the footer.
- Visual: summary card, at-a-glance table, numbered sections with a pinned contents list on desktop.
- Proof: 24-hour rule FR-16; reschedule rule decided 2026-12-09 (05-sessions); requests and decisions FR-17; no-show and technical fault outcomes FR-27 and the session outcome table (architecture, under 10 minutes together); refund window FR-80 (proposed default 3 days, admins can set 1 to 7) and FR-84; monthly plans FR-22 and 08-recurring; practitioner leaves FR-49; reply time is the 5 working day guardrail.
- Invented for the demo (owner, 2026-12-11: dummy page for the MVP): "Most banks show it within 5 to 10 working days", "we will email you before the change takes effect", "a session follows the policy in place when you paid for it", and the scope line. All need legal review (PRD GW-1, GW-9) before launch. If admins change the refund window, the page must read the live value.

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [ ] Humanizer rewrite pass done on this file
- [ ] Approved
- [ ] Legal review
