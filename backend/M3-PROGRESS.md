# M3 Progress Tracker: Discovery

Updated: 12 December 2026

## M3 status

**M3-T2 is complete. M3-T3 is complete.**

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
