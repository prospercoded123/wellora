# My sessions, cancel, refunds and the session room

## On the page

### My sessions

Heading: Your sessions

Tabs: Upcoming, Past

Row: {service} with {name}, {day, date}, {time} {timezone}, status ({Confirmed, Awaiting payment, Completed, Cancelled})

Empty, upcoming: No sessions yet. When you book one, it'll show up here. Button: Find a practitioner

Empty, past: Nothing here yet. Your finished sessions will appear here.

Error: We couldn't load your sessions. Try again.

### Session page

Heading: {service} with {name}

Subtitle: {day, date}, {time} {timezone}

Before the window: You can join from {time_10_min_before}.

Window open: Your session is ready. Button: Join session

Rejoin: Lost your connection? Join again from here. You can rejoin until {end_time_plus_15}.

Camera check: Check your camera and microphone before you join.

Buttons: Message {first_name}, Cancel or reschedule, Report a problem

### Cancel

Heading: Cancel this session?

Body when 24 hours or more: You'll get a full refund of ₦{total} to the card you paid with.

Body when under 24 hours: This session starts in less than 24 hours, so there's no refund.

Buttons: Yes, cancel session, Keep session

Done: Your session is cancelled. {refund_line} We've emailed you the details.

### Reschedule

Heading: Pick a new time

Note: Rescheduling 24 hours or more before your session is free. Less than 24 hours before, it counts as a cancellation and there's no refund.

### Refund request

Heading: Ask for a refund

Subtitle: Tell us what happened. A person on our team will read it.

Field: What happened? Note under it: Please don't include health details or what was said in your session.

Button: Send request

Sent: Request sent. We'll reply within {working_days} working days.

Status: Under review, Approved, Declined ({reason})

Approved: Your refund of ₦{amount} is on its way to the card you paid with.

### Session outcomes

Practitioner didn't show: {name} didn't join your session. We're sorry. You can have a full refund or rebook for free. Buttons: Refund me, Rebook for free

Technical fault: Your session was cut short by a technical fault. You can have a full refund or rebook for free.

You didn't join: It looks like you missed this session. Rebooking or a refund depends on our policy: read it.

### Sessions page as built (2026-12-14, needs approval)

Tabs: Upcoming, Past, Regular, Tests. Button: Book a session. Empty day: Nothing booked on this day.

Needs you: Your session with {name} on {date} was cut short by a technical fault. Refund me, Rebook for free. / How was your session with {name} on {date}? Rate.

Past actions: Rate, Ask for a refund, Receipt, Book again. Refund under review. Refund on its way.

Receipt: Amount, Date, Service, Practitioner, Reference. Download.

Regular tab: Already booked and paid. Start again. You've cancelled regular sessions. There are no future charges. Save changes.

Tests tab: Start, Continue, Finish later, Send answers, Download certificate.

## Notes (not shown)

- Job: Show every session state with exact money outcomes.
- Line budget: heading 1 line, status 1 line, body 3
- Shows when: signed-in client
- Visual: none
- Proof: FR-16 (policy outcome shown before confirm), FR-17 (reason, admin decision, back to original method), FR-24 and FR-25 (token window: 10 minutes before to 15 after end, rejoin), FR-26, FR-27 (a Should-have: no-show and tech failure options). {working_days} is the published target of 5 working days (guardrail in overview). Decided 2026-12-09: a reschedule 24 hours or more ahead is free; under 24 hours it is treated as a cancellation.

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [x] Humanizer rewrite pass done on this file
- [ ] Approved
