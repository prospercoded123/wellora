# Chat

## On the page

### Chat list

Heading: Messages

Row: {name}, last message time, last message (owner, 2026-12-14), number unread. Never preview message text in emails or notifications.

Search: Search conversations. Tabs: All, Unread.

Empty: No messages yet. You can message a practitioner once you've booked a session with them.

### Conversation

Header: {name}

Permanent notice, always visible: This chat isn't for emergencies. If you're in danger, call {emergency_number} or see [crisis help](/crisis).

Privacy line, top of a new chat: Only you and {first_name} can read this chat, and our admin team can see it if we need to keep people safe or look into a report. We log every time they do.

Input: Write a message
Button: Send

States: Sending, Sent, Couldn't send. Tap to try again.

Offline: You're offline. We'll send your message when you're back.

Report: Report this message. Heading: Report a message. Body: Tell us what's wrong. Our team will look at the messages you report. Button: Send report

Reported: Thanks. We'll look into it and get back to you.

### Alerts

New message notification, in-app and email: You have a new message.

### As built (2026-12-14, needs approval)

Notice: Not for emergencies. If you're in danger, see crisis help. Privacy line: Only you and {first_name} can read this chat. Our team can see it if we need to keep people safe or look into a report, and we log each time.

Voice notes: Record a voice note. While recording: the time as {time} / 2:00 and a live volume meter (screen readers: Recording. It stops at 2:00.). Delete recording. Send voice note. We couldn't use your microphone. Allow it in your browser settings, then try again.

Closed: {first_name} has closed this chat. You can still read it.

Report: Report a message. Report this conversation. Done.

Profile beside the chat: Languages, Fee, Sessions (Video, private chat). View details. Book a session.

## Notes (not shown)

- Job: Make private, between-session contact feel safe, with the safety notice always in view.
- Line budget: notice 2 lines, privacy line 2
- Shows when: a client and practitioner have a booking, past or upcoming, between them
- Visual: none
- Proof: FR-29 to FR-33. Admins can access chats (owner, 2026-12-09); the access is stored, admin screens come later. The line above is honest about that. Every read must go in the audit log (FR-51). Confirm the reasons for access with legal (GW-1). Text only, no attachments (non-goals).

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [x] Humanizer rewrite pass done on this file
- [ ] Approved
