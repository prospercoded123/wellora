# Emails

## On the page

Every email: plain, calm, event first. No promotion. No health details, no message content. Footer on all: Wellora isn't an emergency service. If you need help right now, see {crisis_url}. Sent by Wellora, {company_address}.

### Verify your email

Subject: Confirm your email for Wellora
Preheader: One tap and you can book.
Body: Hi {first_name}, confirm your email to finish setting up your account. Button: Confirm email. The link works for {hours} hours. If you didn't sign up, you can ignore this message.

### Reset your password

Subject: Reset your Wellora password
Preheader: This link works once and expires in 1 hour.
Body: Hi {first_name}, use the button to choose a new password. Button: Reset password. If you didn't ask for this, ignore this email. Your password won't change.

### Booking confirmed (client)

Subject: Your session is booked for {day}, {time}
Preheader: With {practitioner_name}, on video.
Body: Hi {first_name}, you're all set. Your {service} with {practitioner_name} is on {day, date} at {time} {timezone}. You can join from 10 minutes before. Button: View session. Cancel 24 hours or more before for a full refund.

### Booking confirmed (practitioner)

Subject: New session: {day}, {time}
Body: Hi {first_name}, {client_first_name} booked a {service} with you on {day, date} at {time} {timezone}. Button: View session.

### Receipt

Subject: Your Wellora receipt, ₦{amount}
Body: Thanks, {first_name}. Amount ₦{amount}. Date {date}. Service {service}. Practitioner {practitioner_name}. Reference {reference}.

### Reminders

24 hours: Subject: Tomorrow: your session with {practitioner_name} at {time}. Body: Hi {first_name}, a reminder that your session is tomorrow at {time} {timezone}. Button: View session.
1 hour: Subject: Your session starts in an hour. Body: Hi {first_name}, your session with {practitioner_name} starts at {time}. You can join now. Button: Join session.

### Cancelled

Subject: Your session on {date} was cancelled
Body (by you): Hi {first_name}, your session is cancelled. {refund_line}
Body (by practitioner): Hi {first_name}, {practitioner_name} can't make your session on {date}. We've refunded ₦{amount} in full. Here are other practitioners you can book. Button: Find a practitioner.

### Refund

Subject: Your refund of ₦{amount}
Body: Hi {first_name}, we've refunded ₦{amount} to the card you paid with. Banks can take {days} working days to show it.
Declined: Subject: About your refund request. Body: Hi {first_name}, we've reviewed your request and can't refund this session. {reason}. If you'd like to talk about it, reply to this email.

### Regular sessions charge notice

Subject: We'll charge ₦{amount} on {date}
Body: Hi {first_name}, on {date} we'll charge ₦{amount} to your card ending {last4} for {n} sessions with {practitioner_name} this month. Button: Change or cancel.

### Failed charge

Subject: We couldn't take your payment of ₦{amount}
Body: Hi {first_name}, your payment didn't go through, so your sessions this month aren't confirmed yet. Button: Pay now. Button: Update card. We'll try once more in {hours} hours.

### New message

Subject: You have a new message
Body: Open Wellora to read it. Button: Open messages. (Never the message text, the sender's name or the practitioner's name.)

### Rate your session

Subject: How was your session?
Body: Hi {first_name}, you can rate your session with {practitioner_name}. It takes under a minute and is shown without your name. Button: Rate session.

### Practitioner: verification and licence

Approved: Subject: You're verified on Wellora. Body: Hi {first_name}, you're verified. Add your availability and bank details to go live.
More evidence: Subject: We need a little more from you. Body: Hi {first_name}, {reason}. Button: Upload documents.
Licence reminder: Subject: Your licence expires on {date}. Body: Hi {first_name}, send your renewed licence before {date} so clients can keep booking you.
Payout sent: Subject: ₦{amount} is on its way. Body: Hi {first_name}, we've sent ₦{amount} to your {bank} account ending {last4}.
Payout failed: Subject: Your withdrawal didn't go through. Body: Hi {first_name}, the ₦{amount} is back in your available balance. Please check your bank details.

## Notes (not shown)

- Job: Tell people what happened and what to do, without exposing anything private.
- Line budget: subject 1 line, preheader 1 line
- Shows when: per event in FR-52 and the related requirements
- Visual: wordmark, one button per email
- Proof: FR-52 (no health details or message content), FR-33 (new-message text), FR-62 (one rating prompt), FR-70 (charge notice 2 days before), FR-16 and FR-17 (refunds), FR-48 (licence reminders 30 and 7 days before). Email only: no SMS or WhatsApp. Never mention the nature of care, test names or diagnoses in subjects. Bank refund times {days} depend on the payment provider.

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [x] Humanizer rewrite pass done on this file
- [ ] Approved
