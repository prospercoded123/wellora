# Chat

## On the page

### Chat list

Heading: Messages

Row: {name}, last message time. New message badge. Never preview message text in the list.

Empty: No messages yet. You can message a practitioner once you've booked a session with them.

### Conversation

Header: {name}

Permanent notice, always visible: This chat isn't for emergencies. If you're in danger, call {emergency_number} or see [crisis help](/crisis).

Privacy line, top of a new chat: Only you and {first_name} can read this chat. Wellora doesn't read it unless you report a message.

Input: Write a message
Button: Send

States: Sending, Sent, Couldn't send. Tap to try again.

Offline: You're offline. We'll send your message when you're back.

Report: Report this message. Heading: Report a message. Body: Tell us what's wrong. Our team will see only the messages you report. Button: Send report

Reported: Thanks. We'll look into it and get back to you.

### Alerts

New message notification, in-app and email: You have a new message.

## Notes (not shown)

- Job: Make private, between-session contact feel safe, with the safety notice always in view.
- Line budget: notice 2 lines, privacy line 2
- Shows when: a client and practitioner have a booking, past or upcoming, between them
- Visual: none
- Proof: FR-29 to FR-33. "Wellora doesn't read it unless you report" holds only if admins truly can't read chats outside a report: confirm admin access rules and the audit log (FR-51) before shipping. Text only, no attachments (non-goals).

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [x] Humanizer rewrite pass done on this file
- [ ] Approved
