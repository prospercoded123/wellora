# Admin console

## On the page

Admin copy is plain and functional. No personality.

### Sign in

Heading: Admin sign in. Fields: Email, Password. Then: Enter your 6-digit code. Error: That code didn't work. Try again. Refused: Admin sign-in needs two-factor authentication. Set it up to continue.

### Practitioners

Tabs: Invited, In review, Verified, Suspended, Expiring soon

Actions, each asks for a reason: Invite practitioner, Approve, Request more evidence, Reject, Suspend, Reactivate

Invite: Email, Profession. Note: The invite link works once and expires in 7 days.

Verification record: Checklist items, Evidence checked, Reviewer, Licence expiry date, Next review date

Suspend confirm: Suspending {name} will cancel {n} future sessions with full refunds and end regular sessions. Clients will be offered other practitioners. Button: Suspend. Button: Cancel.

### Bookings and refunds

Filters: Status, Date, Practitioner. Actions: Cancel, Rebook, Mark outcome. Each asks for a reason.

Refund request: {client_id}, reason written by client, Approve or Decline. Decline needs a reason. Note: The client sees your reason.

### Reports and reviews

Reports show the reported content. Admins can also open a chat when a safety concern or dispute needs it; every open is logged with a reason. Hide review text needs a reason. Numeric ratings are not edited.

### Payments

Heading: Daily reconciliation. Body: {n} mismatches. Each mismatch shows the payment, refund or commission, and what Paystack reports.

### Settings

Refund window (1 to 7 days), Minimum payout, Fee ranges, AI recommendations on or off. Note on change: This only applies to sessions completed after you save. It's recorded in the audit log.

### Audit log

Heading: Audit log. Search by person, action or date. Note: Entries can't be edited or removed.

## Notes (not shown)

- Job: Let admins act quickly, with a reason and a record for every action.
- Line budget: labels 1 line
- Shows when: admin role with two-factor on
- Visual: dense tables
- Proof: FR-4, FR-45 to FR-51, FR-80, FR-23, FR-69. Admins can access chat (owner decision). Screens for it aren't being built yet; the data is stored. When they are built, ask for a reason before opening and log each read.

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [x] Humanizer rewrite pass done on this file
- [ ] Approved
