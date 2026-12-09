# Practitioner: invite and setup

## On the page

### Accept invite

Heading: Welcome to Wellora, {first_name}

Subtitle: You've been invited to join as a {profession}. Set up your account to begin verification.

Fields: Password, Confirm password

Consent, own checkbox, unticked:
I've read the [practitioner agreement](/practitioner-agreement) and the [privacy policy](/privacy).

Button: Create my account

Expired: This invite has expired or was already used. Ask {admin_contact} for a new one.

### Verification status

Heading: Your verification

Body by status:

- Waiting for documents: Upload the documents on your checklist. We only use them to check your licence.
- Under review: We're checking your documents. We'll email you when we have an answer.
- More evidence needed: We need a little more from you: {reason}.
- Approved: You're verified. Your profile is live once your bank details and availability are set.
- Not approved: We couldn't verify you this time: {reason}. Contact us if you'd like to talk it through.
- Suspended: Your profile is hidden while {reason}. Contact us to talk it through.

Licence reminder, 30 and 7 days before expiry: Your licence expires on {date}. Please send your renewed licence so clients can keep booking you.

Licence expired: Your licence expired on {date}, so your profile is hidden and you can't take new bookings. It comes back once we've checked your renewal.

### Bank details

Heading: Where should we pay you?

Body: Add your bank account once. We check the account name with Paystack so payouts go to the right place.

Fields: Bank, Account number. After lookup: Account name: {name}. Is that you?

Buttons: Yes, save it, Not me

Error: We couldn't verify that account. Check the number and bank and try again.

## Notes (not shown)

- Job: Get a practitioner verified and ready to be paid with no guesswork.
- Line budget: headings 1 line, body 3
- Shows when: invited practitioners
- Visual: checklist progress
- Proof: FR-43, FR-45 (invite expires in 7 days), FR-46 to FR-48 (statuses, licence reminders 30 and 7 days, hidden on expiry). Document checklist is per profession and not written yet (GW-3). Practitioners can't be published without verified bank details.

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [x] Humanizer rewrite pass done on this file
- [ ] Approved
