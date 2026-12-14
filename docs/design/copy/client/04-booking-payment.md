# Booking and payment

## On the page

### Choose a time

Heading: Pick a time

Subtitle: Times are shown in {your_timezone}.

Slot held: We're holding this time for you for 10 minutes.

Hold expired: That time is free again. Pick it again if you still want it.

Slot taken: Someone just booked that time. Here are the next ones.

### Review and pay

Heading: Review your booking

Summary: {service} with {name}. {day, date}, {time} {timezone}. {duration} minutes on video, here on Wellora.

Total: ₦{total}

Refund note: Cancel 24 hours or more before for a full refund. Less than 24 hours before, there's no refund. [Full refund policy](/refunds)

Consent, own checkbox, unticked:
I agree to the refund policy and to a video session on Wellora. Sessions aren't recorded. You can turn your camera or microphone off at any time.

Consent line under it: We share your first name and the session time with {practitioner_first_name}. Nothing else from your account.

Buttons: Pay ₦{total}, Go back

The Pay button stays off until the box is ticked.

### Paying

Body: Taking you to Paystack to pay securely. Please don't close this page.

### Confirmed

Heading: You're booked

Body: {service} with {name}, {day, date} at {time} {timezone}. We've emailed you a receipt and the details.

Buttons: Add to calendar, View my sessions

### Problems

Payment failed: That payment didn't go through. You haven't been charged. Try again, or use a different card.

Payment pending: We're still waiting to hear from your bank. Don't pay again. We'll email you as soon as it's confirmed.

Payment closed: You closed the payment page. Your time is held for {minutes_left} more minutes.

Not verified email: Confirm your email first so we can send your booking details. Resend link

### As built (2026-12-14, needs approval)

Steps: Pick a time (Service, Day, Time, Review booking). Review your booking. Paying. You're booked: View my sessions / Go to my tests, Message {first_name}, Add to calendar, Receipt, Make it a regular session. Clash: You already have a session with {name} at {time} that day. You can pick another time or continue anyway. Problems: Payment failed, Payment closed, Payment pending, That time just went. Test consent: I agree to the refund policy, to take this test on Wellora, and for {first_name} to see and score my answers.

## Notes (not shown)

- Job: Make the price, the time and the rules clear before money moves.
- Line budget: heading 1 line, summary 3, consent 3
- Shows when: client picks a slot; hold lasts 10 minutes
- Visual: none
- Proof: FR-12 (10 minute hold), FR-13 (time in timezone, total, refund policy, consent before paying), FR-15 (confirmed only after verified payment), FR-16, FR-28 (no recording), FR-18 (receipt). Decided 2026-12-09: practitioners see first name, service and session time only, never email or phone. Payment goes through Paystack: confirm name of the provider can appear in client copy.

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [x] Humanizer rewrite pass done on this file
- [ ] Approved
