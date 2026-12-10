# Proposed NestJS project tree

This is a target structure for the proposed Wellora feature set, adapted to NestJS and Firebase Authentication. It is an architecture proposal, not a list of directories to scaffold all at once. The existing application remains in `backend/`; any move to a monorepo layout should be handled separately.

```text
wellora/
├── backend/
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── app.controller.ts
│   │   ├── app.service.ts
│   │   │
│   │   ├── config/
│   │   │   ├── env.validation.ts
│   │   │   ├── app.config.ts
│   │   │   ├── database.config.ts
│   │   │   ├── redis.config.ts
│   │   │   ├── firebase.config.ts
│   │   │   ├── paystack.config.ts
│   │   │   ├── daily.config.ts
│   │   │   ├── resend.config.ts
│   │   │   ├── storage.config.ts
│   │   │   ├── openrouter.config.ts
│   │   │   └── gemini.config.ts
│   │   │
│   │   ├── database/
│   │   │   ├── database.module.ts
│   │   │   ├── database.service.ts
│   │   │   ├── drizzle/
│   │   │   │   ├── client.ts
│   │   │   │   ├── schema/
│   │   │   │   │   ├── index.ts
│   │   │   │   │   ├── users.ts
│   │   │   │   │   ├── sessions.ts
│   │   │   │   │   ├── invitations.ts
│   │   │   │   │   ├── audit-log.ts
│   │   │   │   │   ├── notifications.ts
│   │   │   │   │   ├── practitioners.ts
│   │   │   │   │   ├── practitioner-verifications.ts
│   │   │   │   │   ├── practitioner-services.ts
│   │   │   │   │   ├── practitioner-availability.ts
│   │   │   │   │   ├── practitioner-blocks.ts
│   │   │   │   │   ├── practitioner-payout-accounts.ts
│   │   │   │   │   ├── evidence-files.ts
│   │   │   │   │   ├── preferences.ts
│   │   │   │   │   ├── slots.ts
│   │   │   │   │   ├── bookings.ts
│   │   │   │   │   ├── booking-status-history.ts
│   │   │   │   │   ├── payment-transactions.ts
│   │   │   │   │   ├── refunds.ts
│   │   │   │   │   ├── reconciliation.ts
│   │   │   │   │   ├── schedules.ts
│   │   │   │   │   ├── schedule-periods.ts
│   │   │   │   │   ├── video-rooms.ts
│   │   │   │   │   ├── attendance-events.ts
│   │   │   │   │   ├── session-outcomes.ts
│   │   │   │   │   ├── conversations.ts
│   │   │   │   │   ├── messages.ts
│   │   │   │   │   ├── instruments.ts
│   │   │   │   │   ├── instrument-questions.ts
│   │   │   │   │   ├── test-attempts.ts
│   │   │   │   │   ├── test-answers.ts
│   │   │   │   │   ├── test-scores.ts
│   │   │   │   │   ├── certificates.ts
│   │   │   │   │   ├── earnings.ts
│   │   │   │   │   ├── payout-settings.ts
│   │   │   │   │   ├── payouts.ts
│   │   │   │   │   ├── reviews.ts
│   │   │   │   │   ├── review-reports.ts
│   │   │   │   ├── practitioner-embeddings.ts
│   │   │   │   ├── recommendation-logs.ts
│   │   │   │   ├── ai-consents.ts
│   │   │   │   ├── outbox.ts
│   │   │   │   └── webhook-events.ts
│   │   │   ├── migrations/
│   │   │   ├── seeds/
│   │   │   │   ├── index.ts
│   │   │   │   ├── users.seed.ts
│   │   │   │   ├── practitioners.seed.ts
│   │   │   │   ├── availability.seed.ts
│   │   │   │   └── instruments.seed.ts
│   │   │   └── transactions.ts
│   │   ├── redis/
│   │   │   ├── redis.module.ts
│   │   │   ├── redis.service.ts
│   │   │   ├── cache.service.ts
│   │   │   ├── rate-limit.service.ts
│   │   │   └── lock.service.ts
│   │
│   │   ├── auth/
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── firebase-admin.service.ts
│   │   │   ├── authenticated-request.ts
│   │   │   ├── decorators/
│   │   │   │   ├── authenticated.decorator.ts
│   │   │   │   ├── current-user.decorator.ts
│   │   │   │   └── roles.decorator.ts
│   │   │   ├── guards/
│   │   │   │   └── roles.guard.ts
│   │   │   ├── ownership.service.ts
│   │   │   ├── dto/
│   │   │   │   └── sync-profile.dto.ts
│   │   │   └── interfaces/
│   │   │       └── authenticated-user.interface.ts
│   │   │
│   │   ├── common/
│   │   │   ├── decorators/
│   │   │   ├── filters/
│   │   │   │   └── http-exception.filter.ts
│   │   │   ├── guards/
│   │   │   ├── interceptors/
│   │   │   ├── middleware/
│   │   │   │   ├── request-id.middleware.ts
│   │   │   │   └── request-logger.middleware.ts
│   │   │   ├── pipes/
│   │   │   │   └── validation.pipe.ts
│   │   │   └── types/
│   │   │       ├── authenticated-request.ts
│   │   │       └── provider-types.ts
│   │   │
│   │   ├── modules/
│   │   │   ├── accounts/
│   │   │   │   ├── accounts.module.ts
│   │   │   │   ├── accounts.controller.ts
│   │   │   │   ├── accounts.service.ts
│   │   │   │   ├── preferences.service.ts
│   │   │   │   ├── account-deletion.service.ts
│   │   │   │   └── dto/
│   │   │   ├── practitioners/
│   │   │   │   ├── practitioners.module.ts
│   │   │   │   ├── practitioners.controller.ts
│   │   │   │   ├── practitioners.service.ts
│   │   │   │   ├── profile.service.ts
│   │   │   │   ├── verification.service.ts
│   │   │   │   ├── expiry.service.ts
│   │   │   │   ├── suspension.service.ts
│   │   │   │   ├── evidence.service.ts
│   │   │   │   ├── availability.service.ts
│   │   │   │   ├── payout-account.service.ts
│   │   │   │   ├── invitation/
│   │   │   │   │   ├── invitation.module.ts
│   │   │   │   │   ├── invitation.controller.ts
│   │   │   │   │   ├── invitation.service.ts
│   │   │   │   │   └── dto/
│   │   │   │   └── dto/
│   │   │   ├── discovery/
│   │   │   │   ├── discovery.module.ts
│   │   │   │   ├── discovery.controller.ts
│   │   │   │   ├── directory.service.ts
│   │   │   │   ├── filter.service.ts
│   │   │   │   ├── ranking.service.ts
│   │   │   │   ├── availability-search.service.ts
│   │   │   │   └── dto/
│   │   │   ├── bookings/
│   │   │   │   ├── bookings.module.ts
│   │   │   │   ├── bookings.controller.ts
│   │   │   │   ├── bookings.service.ts
│   │   │   │   ├── slot-hold.service.ts
│   │   │   │   ├── booking-status.service.ts
│   │   │   │   ├── cancellation.service.ts
│   │   │   │   ├── reschedule.service.ts
│   │   │   │   ├── refund.service.ts
│   │   │   │   └── dto/
│   │   │   ├── payments/
│   │   │   │   ├── payments.module.ts
│   │   │   │   ├── payments.controller.ts
│   │   │   │   ├── payments.service.ts
│   │   │   │   ├── payment-provider.interface.ts
│   │   │   │   ├── reconciliation.service.ts
│   │   │   │   ├── paystack/
│   │   │   │   │   ├── paystack.module.ts
│   │   │   │   │   ├── paystack.adapter.ts
│   │   │   │   │   ├── checkout.service.ts
│   │   │   │   │   ├── transaction.service.ts
│   │   │   │   │   ├── refund.service.ts
│   │   │   │   │   └── webhook.service.ts
│   │   │   │   └── dto/
│   │   │   ├── schedules/
│   │   │   │   ├── schedules.module.ts
│   │   │   │   ├── schedules.controller.ts
│   │   │   │   ├── schedules.service.ts
│   │   │   │   ├── period.service.ts
│   │   │   │   ├── recurring-slot.service.ts
│   │   │   │   ├── monthly-charge.service.ts
│   │   │   │   ├── failed-charge.service.ts
│   │   │   │   ├── dispute.service.ts
│   │   │   │   └── dto/
│   │   │   ├── video/
│   │   │   │   ├── video.module.ts
│   │   │   │   ├── video.controller.ts
│   │   │   │   ├── video.service.ts
│   │   │   │   ├── video-provider.interface.ts
│   │   │   │   ├── daily/
│   │   │   │   │   ├── daily.adapter.ts
│   │   │   │   │   ├── room.service.ts
│   │   │   │   │   ├── token.service.ts
│   │   │   │   │   └── webhook.service.ts
│   │   │   │   ├── attendance.service.ts
│   │   │   │   ├── outcome.service.ts
│   │   │   │   └── dto/
│   │   │   ├── chat/
│   │   │   │   ├── chat.module.ts
│   │   │   │   ├── chat.controller.ts
│   │   │   │   ├── conversation.service.ts
│   │   │   │   ├── message.service.ts
│   │   │   │   ├── read-receipt.service.ts
│   │   │   │   ├── safety.service.ts
│   │   │   │   ├── report.service.ts
│   │   │   │   ├── gateways/
│   │   │   │   │   └── chat.gateway.ts
│   │   │   │   ├── dto/
│   │   │   │   └── events/
│   │   │   │       └── chat.events.ts
│   │   │   ├── testing/
│   │   │   │   ├── testing.module.ts
│   │   │   │   ├── testing.controller.ts
│   │   │   │   ├── instrument.service.ts
│   │   │   │   ├── instrument-approval.service.ts
│   │   │   │   ├── test-attempt.service.ts
│   │   │   │   ├── test-submission.service.ts
│   │   │   │   ├── scoring.service.ts
│   │   │   │   ├── psychologist-review.service.ts
│   │   │   │   ├── instruments/
│   │   │   │   │   ├── phq9.ts
│   │   │   │   │   └── gad7.ts
│   │   │   │   └── dto/
│   │   │   ├── certificates/
│   │   │   │   ├── certificates.module.ts
│   │   │   │   ├── certificates.controller.ts
│   │   │   │   ├── certificate.service.ts
│   │   │   │   └── certificate.generator.ts
│   │   │   ├── earnings/
│   │   │   │   ├── earnings.module.ts
│   │   │   │   ├── earnings.controller.ts
│   │   │   │   ├── earnings.service.ts
│   │   │   │   ├── earnings-ledger.service.ts
│   │   │   │   ├── earnings-stage.service.ts
│   │   │   │   └── earnings-release.service.ts
│   │   │   ├── payouts/
│   │   │   │   ├── payouts.module.ts
│   │   │   │   ├── payouts.controller.ts
│   │   │   │   ├── payouts.service.ts
│   │   │   │   ├── payout-provider.interface.ts
│   │   │   │   ├── auto-payout.service.ts
│   │   │   │   ├── payout-failure.service.ts
│   │   │   │   ├── payout-settings.service.ts
│   │   │   │   └── paystack/
│   │   │   │       ├── paystack-payout.adapter.ts
│   │   │   │       ├── transfer.service.ts
│   │   │   │       ├── recipient.service.ts
│   │   │   │       └── transfer-webhook.service.ts
│   │   │   ├── reviews/
│   │   │   │   ├── reviews.module.ts
│   │   │   │   ├── reviews.controller.ts
│   │   │   │   ├── reviews.service.ts
│   │   │   │   ├── review-eligibility.service.ts
│   │   │   │   ├── review-moderation.service.ts
│   │   │   │   └── review-report.service.ts
│   │   │   ├── recommendations/
│   │   │   │   ├── recommendations.module.ts
│   │   │   │   ├── recommendations.controller.ts
│   │   │   │   ├── recommendations.service.ts
│   │   │   │   ├── consent.service.ts
│   │   │   │   ├── crisis.service.ts
│   │   │   │   ├── needs-extraction.service.ts
│   │   │   │   ├── match.service.ts
│   │   │   │   ├── llm-provider.interface.ts
│   │   │   │   ├── embedding-provider.interface.ts
│   │   │   │   ├── openrouter/
│   │   │   │   │   └── openrouter.adapter.ts
│   │   │   │   ├── gemini/
│   │   │   │   │   └── gemini-embedding.adapter.ts
│   │   │   │   └── dto/
│   │   │   ├── notifications/
│   │   │   │   ├── notifications.module.ts
│   │   │   │   ├── notifications.controller.ts
│   │   │   │   ├── notifications.service.ts
│   │   │   │   ├── email/
│   │   │   │   │   ├── email-provider.interface.ts
│   │   │   │   │   └── resend.adapter.ts
│   │   │   │   ├── templates/
│   │   │   │   │   ├── verification.ts
│   │   │   │   │   ├── booking-confirmation.ts
│   │   │   │   │   ├── refund.ts
│   │   │   │   │   ├── session-reminder.ts
│   │   │   │   │   ├── chat.ts
│   │   │   │   │   └── payout.ts
│   │   │   ├── audit/
│   │   │   │   ├── audit.module.ts
│   │   │   │   ├── audit.controller.ts
│   │   │   │   └── audit.service.ts
│   │   │   └── admin/
│   │   │       ├── admin.module.ts
│   │   │       ├── admin.controller.ts
│   │   │       ├── practitioner-admin.service.ts
│   │   │       ├── refund-admin.service.ts
│   │   │       ├── reconciliation-admin.service.ts
│   │   │       ├── review-admin.service.ts
│   │   │       ├── ai-admin.service.ts
│   │   │       └── payout-admin.service.ts
│   │   │
│   │   ├── jobs/
│   │   │   ├── jobs.module.ts
│   │   │   ├── worker.ts
│   │   │   ├── queue/
│   │   │   │   ├── queue.module.ts
│   │   │   │   ├── queue-names.ts
│   │   │   │   └── bull-board.controller.ts
│   │   │   ├── outbox/
│   │   │   │   ├── outbox.module.ts
│   │   │   │   ├── outbox.service.ts
│   │   │   │   └── outbox-relay.processor.ts
│   │   │   ├── processors/
│   │   │   │   ├── email.processor.ts
│   │   │   │   ├── reminder.processor.ts
│   │   │   │   ├── monthly-charge.processor.ts
│   │   │   │   ├── payment-reconciliation.processor.ts
│   │   │   │   ├── attendance-fallback.processor.ts
│   │   │   │   ├── licence-expiry.processor.ts
│   │   │   │   ├── payout-reconciliation.processor.ts
│   │   │   │   ├── earning-release.processor.ts
│   │   │   │   ├── profile-embedding.processor.ts
│   │   │   │   └── account-deletion.processor.ts
│   │   │   └── schedulers/
│   │   │       ├── reminder.scheduler.ts
│   │   │       ├── monthly-charge.scheduler.ts
│   │   │       ├── reconciliation.scheduler.ts
│   │   │       ├── licence-expiry.scheduler.ts
│   │   │       └── auto-payout.scheduler.ts
│   │   │
│   │   ├── providers/
│   │   │   ├── file-storage/
│   │   │   │   ├── file-storage.interface.ts
│   │   │   │   ├── railway/
│   │   │   │   │   └── railway-storage.adapter.ts
│   │   │   │   └── gcs/
│   │   │   │       └── gcs.adapter.ts
│   │   │   └── analytics/
│   │   │       └── posthog.adapter.ts
│   │   │
│   │   ├── lib/
│   │   │   ├── logger.ts
│   │   │   ├── errors/
│   │   │   │   ├── app-error.ts
│   │   │   │   └── error-codes.ts
│   │   │   ├── money/
│   │   │   │   ├── kobo.ts
│   │   │   │   └── commission.ts
│   │   │   ├── time/
│   │   │   │   ├── utc.ts
│   │   │   │   └── timezone.ts
│   │   │   ├── pagination.ts
│   │   │   ├── ids.ts
│   │   │   ├── crypto.ts
│   │   │   └── retry.ts
│   │   │
│   ├── test/
│   │   ├── fixtures/
│   │   │   ├── paystack/
│   │   │   ├── daily/
│   │   │   ├── bookings/
│   │   │   └── instruments/
│   │   ├── unit/
│   │   ├── integration/
│   │   ├── e2e/
│   │   ├── cross-account/
│   │   └── setup/
│   │
│   ├── scripts/
│   │   ├── migrate.ts
│   │   ├── seed.ts
│   │   └── worker.ts
│   ├── drizzle.config.ts
│   ├── nest-cli.json
│   ├── package.json
│   └── tsconfig.json
│
├── docs/
│   └── architecture/
│       └── nestjs-proposed-tree.md
└── prd/
```

## NestJS conventions

- Each feature is a Nest module. HTTP endpoints live in controllers; business logic lives in injectable services.
- Firebase issues the client ID token. `FirebaseAuthGuard` verifies it with Firebase Admin, and the authenticated identity is mapped to the Wellora user profile in PostgreSQL.
- Authorization is enforced with role and resource-ownership guards; protected routes do not trust user IDs supplied by the client.
- External integrations are behind provider interfaces and Nest dependency-injection tokens, with provider-specific adapters kept separate.
- Queue processors run in a worker Nest application context, separate from the HTTP bootstrap. Jobs must be idempotent.
- Add modules and tables incrementally along the delivery plan; this full tree is not a request to create empty placeholders for every feature.
