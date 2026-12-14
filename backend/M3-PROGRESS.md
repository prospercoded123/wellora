# M3 Progress Tracker: Discovery

Updated: 12 December 2026

## M3 status

**M3-T1, M3-T2, M3-T3, M3-T11.1, and M3-T11.2 (partial) are complete.**
M3-T4 (Profile fields) is deferred to M4 - backend API complete, awaiting frontend UI.
M3-T6.3 (Fee validation) is deferred to M4.

## M3-T1: Contact-detail settings

- [x] UpdateContactDetailDto with phone number validation
- [x] `updateContactDetail(userId, dto)` service method
- [x] PATCH `/clients/me/contact-detail` endpoint

## M3-T2: Guided preferences questionnaire

- [x] Client preference DTOs (created)
- [x] GET `/clients/me/preferences` endpoint
- [x] PATCH `/clients/me/preferences` endpoint
- [ ] Questionnaire UI integration (frontend-owned)

## M3-T3: Directory and filters

- [x] GET `/practitioners` endpoint with filtering
- [x] Practitioner search/ranking service
- [x] Next available slot calculation
- [x] Availability window filtering
- [x] Redis caching (60 seconds TTL)

### M3-T3 Implementation Details

**Filters implemented:**
- `specialtyIds` - Filter by practitioner specialties (AND logic)
- `languageCodes` - Filter by practitioner languages (AND logic)
- `serviceType` - Filter by service type (psychology, occupational_therapy, online_test)
- `feeMinKobo` / `feeMaxKobo` - Filter by fee range
- `availabilityWindowStart` / `availabilityWindowEnd` - Filter by preferred time window (UTC)
- `clientTimezone` - Client's timezone for window interpretation

**Services created:**
- `RankingService` - Calculates practitioner scores based on language match, fee match, rating
- `ReviewerRankingService` - Aggregates practitioner ratings from reviews
- `AvailabilitySlotCalculatorService` - Finds next available slot considering rules, exceptions, and bookings

**Caching:**
- Results cached for 60 seconds using Redis
- Cache key includes all filter parameters

## M3-T11.1: Notification preferences

- [x] BatchUpdateNotificationPreferencesDto with type and channel validation
- [x] `getNotificationPreferences(userId)` service method
- [x] `updateNotificationPreferences(userId, dto)` service method
- [x] GET `/clients/me/notification-preferences` endpoint
- [x] PATCH `/clients/me/notification-preferences` endpoint
