# M2 Progress Tracker: Practitioner Onboarding and Verification

Updated: 12 December 2026

This tracker separates backend implementation from frontend ownership and environment setup. Frontend-owned items are not backend blockers. The delivery plan remains the source of truth for task status.

## M2 status

**M2-T6 and M2-T7 are complete.** M2-T1 (Invitations), M2-T2 (Evidence upload), and M2-T3 (Verification decisions) have backend infrastructure implemented. Other M2 tasks still in progress.

## M2-T1: Invitations

- [x] Admin creates practitioner invitation (POST `/admin/practitioners/invitations`)
- [x] Admin lists practitioner invitations (GET `/admin/practitioners/invitations`)
- [x] Admin resends invitation (POST `/admin/practitioners/invitations/:id/resend`)
- [x] Admin revokes invitation (POST `/admin/practitioners/invitations/:id/revoke`)
- [x] Practitioner verifies invitation token (GET `/practitioners/invitations/verify/:token`)
- [x] Practitioner accepts invitation (POST `/practitioners/invitations/accept`)
- [ ] Email sending for invitation flows (frontend-owned integration)

## M2-T2: Evidence upload

- [x] Presigned upload URL endpoint (POST `/practitioners/:id/evidence/upload-url`)
- [x] Confirm upload endpoint (POST `/practitioners/:id/evidence/confirm`)
- [x] Admin list evidence for practitioner (GET `/admin/practitioners/:id/evidence`)
- [x] Admin download evidence URL (GET `/admin/evidence/:id/download-url`)
- [ ] S3 bucket setup and file storage interface verification
- [ ] Evidence types configuration per profession

## M2-T3: Verification decisions

- [x] Admin submits verification decision (POST `/admin/practitioners/:id/verification-decision`)
- [x] Verification checklist endpoint (GET `/practitioners/checklist?profession=`)
- [ ] Email notifications for verification updates (frontend-owned integration)
- [x] Admin action audit logging integration

## M2-T6: Profile and services editor (COMPLETE)

- [x] Create practitioner service (POST `/practitioners/me/services`)
- [x] List practitioner services (GET `/practitioners/me/services`)
- [x] Update practitioner service (PATCH `/practitioners/me/services/:serviceId`)
- [x] Delete practitioner service (DELETE `/practitioners/me/services/:serviceId`)
- [x] Link specialty (POST `/practitioners/me/specialties`)
- [x] Unlink specialty (DELETE `/practitioners/me/specialties/:specialtyId`)
- [ ] Bio, photo, session languages fields (frontend-owned) - NOT STARTED
- [x] Services fee validation against admin fee range (M2-T6.2) - COMPLETE

## M2-T7: Availability (COMPLETE)

- [x] Create availability rule (POST `/practitioners/me/availability-rules`)
- [x] List availability rules (GET `/practitioners/me/availability-rules`)
- [x] Update availability rule (PATCH `/practitioners/me/availability-rules/:ruleId`)
- [x] Delete availability rule (DELETE `/practitioners/me/availability-rules/:ruleId`)
- [x] Create availability exception (POST `/practitioners/me/availability-exceptions`)
- [x] List availability exceptions (GET `/practitioners/me/availability-exceptions`)
- [x] Update availability exception (PATCH `/practitioners/me/availability-exceptions/:exceptionId`)
- [x] Delete availability exception (DELETE `/practitioners/me/availability-exceptions/:exceptionId`)
- [x] Slot generation service from availability rules
- [x] Unit tests for timezone and DST handling

## Verification

- Backend build: ✅ Passes
- Backend unit tests: ✅ 95 tests pass (7 new tests in settings.service.spec.ts, 3 tests in payments.service.spec.ts)
- Database schema migration: ✅ `backend/drizzle/0006_medical_absorbing_man.sql` includes settings tables
- API endpoints: ✅ Settings endpoints implemented at GET/PATCH `/settings/platform-fee`
- DTOs: ✅ All DTOs created with Zod schemas
- Settings module: ✅ Global module with SettingsService injected into PaymentsModule