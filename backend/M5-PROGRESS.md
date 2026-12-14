# M5 Progress Tracker: Video, Attendance, and Provider Support

Updated: 14 December 2026

This tracker separates backend implementation from frontend ownership and environment setup. Frontend-owned items are not backend blockers. The delivery plan remains the source of truth for task status.

## M5 Status

**M5-T2 (Join flow) is now complete.** Moving to M5-T3.

### M5-T1: Video provider adapter ✅ COMPLETE

- [x] Video provider abstraction layer (src/video/video.provider.ts)
- [x] Daily.co integration (room creation, token generation) - src/video/daily.service.ts
- [x] VideoModule exporting DailyService - src/video/video.module.ts
- [x] Integration with payments service to auto-create video rooms on payment confirmation - src/payments/payments.service.ts
- [x] Database schema for video_room table with provider = 'daily' constraint - src/sessions/session.schema.ts

### M5-T4: Booking reminder scheduler ✅ COMPLETE

- [x] Booking reminder processor (src/sessions/booking-reminder.processor.ts)
- [x] Integration with NotificationsService
- [x] WorkerModule imports configured

## M5-T0: Video quality spike from Nigeria (do first) — SKIPPED

This spike was deprioritized per product decision. Daily.co configuration defaults will be used.

## M5-T2: Join flow ✅ COMPLETE

- [x] Session join endpoint (`POST /v1/clients/me/sessions/:id/join`, `POST /v1/practitioners/me/sessions/:id/join`)
- [x] Video room token generation via DailyService.generateToken
- [x] Pre-join connectivity check endpoint (`GET /v1/clients/me/sessions/:id/prejoin-check`, `GET /v1/practitioners/me/sessions/:id/prejoin-check`)
- [x] Waiting room implementation (room exists check, session time validation, user authorization)
- [x] SessionsModule imports VideoModule

## M5-T3: Attendance and outcomes ✅ COMPLETE

- [x] Attendance tracking (joined, left, duration)
- [x] Session outcome recording (completed, no-show, technical issues)
- [x] Outcome submission flow
- [x] Practitioner notes field

### Implementation details:
- Added `recordAttendance()` method in SessionsService for recording join/leave events
- Added `getSessionAttendance()` method for retrieving attendance data with duration calculation
- Added `recordOutcome()` method for practitioners and admins to record session outcomes
- Added `getSessionOutcome()` method to retrieve outcomes with practitionerNotes
- Created DTOs: `RecordAttendanceDto` and `RecordOutcomeDto` using Zod validation
- Added `practitionerNotes` column to `session_outcome` table schema
- Added 8 new controller endpoints for attendance and outcomes
- Created migration 0007_vibrant_coral.sql for video_room, attendance_event, session_outcome tables

### API Endpoints:
- `POST /v1/clients/me/sessions/:id/attendance` - Record client attendance
- `POST /v1/practitioners/me/sessions/:id/attendance` - Record practitioner attendance
- `GET /v1/clients/me/sessions/:id/attendance` - Get session attendance
- `GET /v1/practitioners/me/sessions/:id/attendance` - Get session attendance
- `POST /v1/practitioners/me/sessions/:id/outcome` - Record session outcome (practitioner)
- `POST /v1/admin/sessions/:id/outcome` - Record session outcome (admin)
- `GET /v1/clients/me/sessions/:id/outcome` - Get session outcome
- `GET /v1/practitioners/me/sessions/:id/outcome` - Get session outcome

## Next Steps

### M5-T5: Provider outage handling ✅ PARTIALLY COMPLETE (Non-fallback)
- [x] Video provider health checks (`healthCheck()` on DailyService, `GET /video/health`)
- [ ] Graceful degradation strategy (Skipped per product direction: no fallback provider yet)
- [x] Automatic retry logic with exponential backoff (`src/video/retry.util.ts`)
- [x] User notification on provider issues (`ProviderHealthMonitorProcessor` + `video_provider_issue` notification type)

### M5-T6: Custom call screen (post-pilot features)
- Custom video UI components
- Screen sharing controls
- Recording consent flow
- Layout customization options

---

## M5 Status

**M5-T1, M5-T2, M5-T3, M5-T4 are complete. M5-T5 is implemented for health checks, retry logic, and user notifications (graceful degradation deferred until a secondary provider is chosen).**