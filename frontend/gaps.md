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

## Before launch

- [ ] Crisis contacts: none yet, so the crisis page shows no call buttons. Add verified ones in `src/lib/contact.ts` (GW-4). Most urgent.
- [ ] Support email: not set. Help and For practitioners say contact details are coming soon (`src/lib/contact.ts`).
- [ ] Privacy, terms and refund pages are drafts and say so. Legal review needed (GW-1, GW-9).
- [ ] New page copy needs approval (copy/public/15 to 18, copy/legal/03 and 04).
- [ ] How we rank leaves out the weights until the formula is final.
- [ ] Sample practitioners are made up but shown as verified. Replace.
- [ ] Social links are placeholders.
- [ ] Auth screens are not connected: wire Firebase in `src/lib/auth.ts`, enable Google and Apple there (Apple needs a developer account).
- [ ] "10+ practitioners" and its faces on the auth pages are placeholders.

## Dashboard

- [ ] Sessions, messages and notifications are made up (`src/data/sampleDashboard.ts`).
- [ ] Backend cancel only handles held and unpaid bookings, not confirmed ones; there is no reschedule route.
- [ ] `GET clients/me/sessions` returns the profession as `practitionerName`, and no photo.

- [ ] Chat is front end only (`src/lib/chatStore.ts`): no chat API, socket, voice storage or report route yet. Reports go nowhere.
- [ ] The chat crisis notice has no phone numbers until crisis contacts are set (FR-31 asks for them).

- [ ] Sessions page is front end only: ratings, refunds, receipts, regular sessions, tests and certificates have no API. Receipts and certificates download as plain text.
- [ ] Test questions are stand-ins, not an approved instrument (GW-5). Card update has no Paystack link yet.

- [ ] Ratings are now 1 to 5 stars (PRD). The backend still allows 1 to 10 (`review.schema.ts` check) and ranking divides by 10 (`ranking.service.ts`, `reviewer-ranking.service.ts`). Change both, with a generated migration.

- [ ] Regular sessions now allow several days, each with its own time (PRD FR-19, `recurring_schedule_slot`). The backend table still holds one weekday and time: add the slot table with a generated migration. Practitioner free times on that dialog are sample data.

- [ ] Directory is sample data (`src/data/directory.ts`). The search API has no rating, session-times filter, sort or text search, and needs a client login, so the public page needs a public endpoint.
- [ ] Saving a practitioner (bookmark) is not in the PRD and lasts for the tab only.

- [ ] Booking is front end only: open times are made from usual hours (`src/lib/slots.ts`), the hold is a timer on the page, and payment is a stand-in (`src/lib/payment.ts`; `?pay=failed|pending|closed|taken` previews each result). Wire booking, Paystack redirect and server verification.
- [ ] Profile bios and reviews are made up. The email-not-verified state on booking waits for sign-in.

## Home page

- [ ] Sign up, Log in, the directory links and the topic guide wait for the client pages.
- [ ] Dr Bello is a woman in the chat and video, and Ibrahim Bello in the booking demo.
- [ ] The fourth practitioner card is cut off at 1440px.

## Pages not built

Client, practitioner and admin screens: see `docs/design/app-pages.md`.

## Design system

- [ ] No components yet for app screens: inputs, tables, status labels.
- [ ] `design-system.html` shows the light theme only.
