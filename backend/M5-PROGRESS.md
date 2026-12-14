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

## M5-T3: Attendance and outcomes

- [ ] Attendance tracking (joined, left, duration)
- [ ] Session outcome recording (completed, no-show, technical issues)
- [ ] Outcome submission flow
- [ ] Practitioner notes field

## M5-T5: Provider outage handling

- [ ] Video provider health checks
- [ ] Graceful degradation strategy
- [ ] Automatic retry logic
- [ ] User notification on provider issues

## M5-T6: Custom call screen (could, after pilot)

- [ ] Custom video UI components
- [ ] Screen sharing controls
- [ ] Recording consent flow
- [ ] Layout customization options