# Gaps

Things to fix later. Last updated 2026-12-14.

## Light theme

Dark is the default. Light was tuned on 2026-12-14: waves, secondary buttons, icons, cards, shadows and the closing illustration.

To decide:
- [x] App mockups follow the theme (2026-12-14): phone, laptop, How it works scenes, call screen and demo use the shared `--mock-*` tokens in `index.css`. Dark is the original look; light is the matching light set.
- [ ] Light illustrations for the hero, verification and How it works were wired in (`ThemedIllustration.tsx`) outside the light-theme pass. Check them on screen.
- [ ] Light home page: plain white (current), or the block colours described in `design.md`.
- [ ] First visit: always dark (current), or follow the device setting.

Not checked in light:
- [ ] How it works scenes past the first two, the Weekly pricing view and the practitioner FAQ tab.
- [ ] Phone widths below the verification section.
- [ ] Contrast of every colour pair with the check script.

## Home page

- [ ] "Need help now?" and "Crisis help" go nowhere. Most urgent.
- [ ] Sign up, Log in, Find a practitioner, See how we verify and See prices are placeholders.
- [ ] Sample practitioners are made up but shown as verified. Replace before launch.
- [ ] Dr Bello is a woman in the chat and video, and Ibrahim Bello in the booking demo.
- [ ] The fourth practitioner card is cut off at 1440px.
- [ ] Social links are placeholders. Privacy and Terms pages are missing.

## Pages not built

- Public: crisis help, how we verify, how we rank, pricing, for practitioners, help, privacy, terms.
- Client: sign up and log in, preferences, directory, profile, booking and payment, sessions and video, chat, tests, recurring sessions, reviews, account settings, AI recommendations (after pilot).
- Practitioner: invite and onboarding, profile and availability, bookings and clients, earnings and payouts, test review.
- Admin: verification, bookings, refunds, payment checks, review moderation, settings, audit log.

## Design system

- [ ] No components yet for app screens: inputs, tables, status labels.
- [ ] `design-system.html` shows the light theme only.
