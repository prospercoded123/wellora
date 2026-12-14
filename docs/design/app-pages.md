# App pages: client, practitioner, admin

One place to see every signed-in screen, its words, its requirements and what the backend offers today. Client sign up, log in, reset, preferences (`/start`), the dashboard shell, Home, Find, profile, booking, Messages and Sessions are built (UI only, not connected). Suggested paths are proposals.

"API" lists route decorators found in `backend/src/**/*.controller.ts` on 2026-12-14, all under `/v1`. Their behaviour wasn't checked. "None" means no controller route exists.

## Frames (design.md)

| Area | Frame |
|---|---|
| Client | One dashboard. Top bar on desktop, bottom tabs on phones: Home, Find, Sessions, Messages. Profile, preferences, settings and log out sit in the avatar menu |
| Practitioner | Same kind of shell, with a left sidebar: Sessions, Availability, Profile, Earnings, Tests |
| Admin | Dense left sidebar with tables |
| Preferences, booking, tests | One question per screen, 560px column, progress dots, Back left, Continue right |

Rules everywhere: tokens only, both themes, each consent its own unticked step, and the Know Before You Go block (what happens next, who sees this, what it costs) wherever money moves, data is shared or a session starts. Every screen needs loading, empty and error states.

## Client dashboard

Agreed 2026-12-14: one coherent view. Every section keeps its own URL but renders inside the same shell, so only the middle of the screen changes.

```
Wellora    Home  Find  Sessions  Messages       Need help now?  (avatar)
---------------------------------------------------------------
                    the section you're on
```

| Section | Holds | Path |
|---|---|---|
| Home | Next session, unread messages, the top 3 suggested practitioners (`/start` ends on the same three) | `/app` |
| Find | Directory, profile, booking and payment | `/app/find` |
| Sessions | Upcoming and past, cancel and refunds, regular sessions, tests, reviews | `/app/sessions` |
| Messages | Chats | `/app/messages` |
| Avatar menu | Profile, preferences, settings, delete account, log out | `/app/settings` |

Outside the shell: sign up, log in, reset and `/start` (before the dashboard), and the video session (full screen, no bar).

Signed out (proposed, not confirmed): visitors can browse Find, with Home, Sessions and Messages hidden until they log in. FR-1 already lets unverified users browse; booking stays blocked.

| Screen | Path | Copy (`copy/client/`) | Requirements | API |
|---|---|---|---|---|
| Sign up, verify, log in, reset | `/signup`, `/login`, `/reset` | 01-account | FR-1 to FR-3 | `POST auth/profile`, `GET auth/session` (sign-in itself is Firebase) |
| Preferences (first time) | `/start` | 02-preferences | FR-8, FR-78 | `GET, PATCH clients/me/preferences` |
| Home | `/app` | 12-dashboard | None of its own | `GET clients/me/sessions`, `GET practitioners`. None for messages |
| Directory | `/app/find`, public at `/practitioners` | 03-directory-profile | FR-9, FR-11, FR-78 | `GET practitioners` |
| Practitioner profile | `/app/find/:id` | 03-directory-profile | FR-10, FR-59 | None for a single profile |
| Booking and payment | `/app/find/:id/book` | 04-booking-payment | FR-12 to FR-15, FR-90 | `POST clients/me/sessions`, `POST payments/callback` |
| My sessions, cancel, refunds | `/app/sessions` | 05-sessions | FR-16 to FR-18, FR-27 | `GET clients/me/sessions`, `PATCH .../:id/cancel`. None for reschedule or refunds |
| Video session | `/app/sessions/:id/call` | 05-sessions | FR-24 to FR-28 | None |
| Chat | `/app/messages` | 06-chat | FR-29 to FR-33, FR-87, FR-88 | None |
| Tests and certificate | `/app/sessions/tests/:id` | 07-tests | FR-34 to FR-39 | None |
| Regular sessions | `/app/sessions/regular` | 08-recurring | FR-19 to FR-22, FR-70 to FR-77 | None |
| Ratings and reviews | prompt on a session | 09-reviews | FR-57 to FR-62 | None |
| Settings and delete account | `/app/settings` | 10-account-settings | FR-5, FR-6 | `clients/me/profile`, `contact-detail`, `notification-preferences`, `GET auth/account/deletion-info`, `DELETE auth/account` |
| Suggested practitioners (after pilot) | `/app/find/suggestions` | 11-ai-recommendations | FR-63 to FR-69 | None |

## Practitioner

| Screen | Suggested path | Copy (`copy/practitioner/`) | Requirements | API |
|---|---|---|---|---|
| Accept invite | `/practitioner/invite/:token` | 01-invite-onboarding | FR-45 | `GET practitioners/invitations/verify/:token`, `POST .../accept` |
| Verification status and documents | `/practitioner/verification` | 01-invite-onboarding | FR-46 to FR-48 | `GET practitioners/checklist`, evidence `upload-url` and `confirm` |
| Profile and services | `/practitioner/profile` | 02-profile-availability | FR-40 | `practitioners/me/services`. None for bio or photo |
| Availability | `/practitioner/availability` | 02-profile-availability | FR-41 | `practitioners/me/availability-rules`, `availability-exceptions` |
| Bookings and clients | `/practitioner/sessions` | 03-bookings-clients | FR-42 | `GET practitioners/me/sessions` |
| Bank details, earnings, payouts | `/practitioner/earnings` | 04-earnings-payouts | FR-43, FR-79 to FR-86 | None |
| Test review | `/practitioner/tests` | 02-profile-availability (Tests), 07-tests | FR-37, FR-39 | None |
| Practitioner agreement (public page) | `/practitioner-agreement` | legal/01-plain-summaries, summary only | GW-9 | Not needed |

## Admin

All words are in `copy/admin/01-admin-console.md`.

| Screen | Suggested path | Requirements | API |
|---|---|---|---|
| Sign in with two factors | `/admin/login` | FR-4 | `GET auth/session` |
| Invitations and verification | `/admin/practitioners` | FR-45 to FR-49 | `admin/practitioners/invitations` (create, list, resend, revoke), evidence list and download, `verification-decision` |
| Bookings and refunds | `/admin/bookings` | FR-17, FR-50 | None |
| Reports and reviews | `/admin/reports` | FR-32, FR-61 | None |
| Payments check | `/admin/payments` | FR-23 | None |
| Settings (refund window, minimum payout) | `/admin/settings` | FR-80 | None |
| Audit log | `/admin/audit-log` | FR-51 | `GET admin/audit-log` |

## Still missing

- Layout drawings for individual screens.
- Find, Sessions, Messages and Settings screens: their routes show "Nothing here yet".
- Shared components: inputs, selects, tables, status labels, dialogs, app shells.
- Approval of the app copy.
- A router. Public pages are picked by path in `frontend/src/App.tsx`; signed-in screens need real routing and route guards.
