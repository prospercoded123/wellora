# M4 Progress Tracker: Booking Flow and Notification Integration

Updated: 12 December 2026

This tracker separates backend implementation from frontend ownership and environment setup. Frontend-owned items are not backend blockers. The delivery plan remains the source of truth for task status.

## M4 Status

M4 focuses on completing the booking workflow infrastructure and notification system integration.

**Completed:** M4-T1 (Session booking creation) ✅
**In Progress:** M4-T2 (Session management) - practitioner endpoints

## M3 Remaining Tasks (Backend-owned completion)

### M3-T4: Client profile fields (bio, photo, session languages)

- [x] Extend client profile schema with `bio`, `photoUrl`, `sessionLanguages` fields
- [x] Create `UpdateProfileDto` with bio, photoUrl, sessionLanguages validation
- [x] `GET /clients/me/profile` endpoint - retrieves bio, photoUrl, sessionLanguages
- [x] `PATCH /clients/me/profile` endpoint - updates bio, photoUrl, sessionLanguages
- [ ] Session languages UI is frontend-owned; backend API complete

### M2-T6.2: Services fee validation

- [ ] Admin fee range configuration (admin settings endpoint)
- [ ] Backend validation of practitioner service fees against admin range
- [ ] Error response when fee is outside allowed range
- [ ] Fee validation middleware or service helper

### M3-T11.2: Notification system integration

- [x] Notification types defined in `notifications/notification.schema.ts` (13 types)
- [x] `NotificationsService.send()` method with preference checking
- [x] `NotificationHelper` class for easy integration points
- [x] In-app notification creation via `createInApp()`
- [ ] Email templates for booking/payment notifications (requires resource data)
- [ ] Email sending integration (ready via `queueEmail()` - needs actual booking/payment data)
- [ ] Booking workflow integration (when booking endpoints are implemented)
- [ ] Payment workflow integration (when payment endpoints are implemented)
- [ ] Booking reminder scheduler (cron job for 24h before sessions)

### M3-T2: Guided preferences questionnaire

- [ ] Questionnaire data model and storage
- [ ] API endpoints for questionnaire responses
- [ ] Preferences scoring algorithm (frontend-owned UI)

## M4 New Features

### M4-T1: Session booking creation ✅

- [x] Session model schema (uses existing booking table + session-specific tables)
- [x] Session status enum and transitions (held, awaiting_payment, confirmed, cancelled, etc.)
- [x] Booking conflict detection
- [x] POST `/clients/me/sessions` endpoint
- [x] Session validation (practitioner availability, fee, etc.)

### M4-T2: Session management ✅

- [x] GET `/clients/me/sessions` (upcoming/past sessions)
- [ ] GET `/practitioners/me/sessions` (practitioner's sessions)
- [x] PATCH `/clients/me/sessions/:id/cancel`
- [ ] Session cancellation policy enforcement
- [ ] Refund calculation for cancellations

## Verification

- [ ] Backend build: ✅ Passes
- [ ] Backend unit tests: Running tests pass
- [ ] Database schema in sync: Apply migrations before testing
- [ ] API endpoints implemented with proper RBAC
- [ ] DTOs created with Zod schemas