# Account: sign up, verify, log in, reset

## On the page

### Sign up

Heading: Create your Wellora account

Subtitle: It takes a minute. You choose what to share and when.

Fields: Email, Password, Preferred session language (English is the default)

Consent, own checkbox, unticked:
I confirm I'm 18 or older.

Consent, own checkbox, unticked:
I've read the [privacy policy](/privacy) and [terms](/terms).

Button: Create account

Under the button: Already have an account? Log in

Error, email taken: That email already has an account. Log in, or reset your password.

Error, weak password: Use at least {min_length} characters. A short phrase you'll remember works well.

### Check your email

Heading: Check your email

Body: We sent a link to {email}. Open it to confirm your account. You need to do this before you can book.

Buttons: Resend link, Change email

Resent: Sent again. It can take a few minutes.

Link expired: That link has expired. We'll send you a new one.

### Log in

Heading: Welcome back

Fields: Email, Password

Buttons: Log in, Forgot your password?

Error: That email and password don't match. Try again, or reset your password.

### Reset password

Heading: Reset your password

Body: Enter your email and we'll send you a link. It works once and expires in 1 hour.

Button: Send reset link

Sent: If {email} has an account, a link is on its way.

New password heading: Choose a new password

Success: Your password is changed. We've logged you out everywhere else, so log in again.

Link expired: That link has expired or was already used. Ask for a new one.

### Added with the built screens (2026-12-14, needs approval)

Sign up and log in: Continue with Google, Continue with Apple, or.

Sign up, second step: Signing up as {email}. Change. Field: Your name. Button: Create account.

Log in, under the form: New to Wellora? Create an account

Reset, new password: Field: New password. Button: Save password. Title after success: Password changed. Link: Back to log in

Side panel: Talk to someone qualified. Privately. / Sessions are never recorded. Practitioners don't see your email or phone number. You choose what to share. / 10+ practitioners across all your needs

Until accounts are wired: Accounts aren't open yet. Please check back soon.

## Notes (not shown)

- "10+" and the three faces are placeholders (owner, 2026-12-14). Make them real before launch.
- Google and Apple sign-in come from the owner's reference; PRD FR-1 lists email and password only.

- Job: Get a client in safely with each consent as its own choice.
- Line budget: headings 1 line, subtitles 2
- Shows when: signed-out users; "check your email" after sign-up
- Visual: none
- Proof: FR-1 (18+ confirmation, email verified before booking, language), FR-2 (reset link 1 hour, single use, sessions end). The "if it has an account" wording avoids revealing who has an account, but sign-up already reveals taken emails: decide with security. {min_length} comes from the auth rules.

## Checks

- [ ] Read as a first-time visitor: every line is clear on its own
- [x] Checked against the project's language skill
- [x] Humanizer rewrite pass done on this file
- [ ] Approved
