DO $$
DECLARE
	target record;
	invalid_count bigint;
BEGIN
	FOR target IN
		SELECT * FROM (VALUES
			('audit_log', 'id'),
			('audit_log', 'actor_user_id'),
			('account_deletion_blocker', 'id'),
			('account_deletion_blocker', 'user_id'),
			('account_deletion_blocker', 'resource_id'),
			('account_deletion_request', 'id'),
			('account_deletion_request', 'user_id'),
			('auth_token', 'user_id'),
			('session', 'user_id'),
			('user', 'id'),
			('notification', 'id'),
			('notification', 'user_id')
		) AS columns_to_check(table_name, column_name)
	LOOP
		EXECUTE format(
			'SELECT count(*) FROM %I WHERE %I IS NOT NULL AND %I !~ %L',
			target.table_name,
			target.column_name,
			target.column_name,
			'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
		) INTO invalid_count;
		IF invalid_count > 0 THEN
			RAISE EXCEPTION 'Cannot convert %.% to uuid: % row(s) are not UUIDs',
				target.table_name, target.column_name, invalid_count;
		END IF;
	END LOOP;

	IF EXISTS (
		SELECT 1 FROM "user"
		GROUP BY lower("email")
		HAVING count(*) > 1
	) THEN
		RAISE EXCEPTION 'Cannot create case-insensitive user email index: duplicate email addresses exist';
	END IF;

	IF EXISTS (
		SELECT 1 FROM "user"
		WHERE "role" NOT IN ('client', 'practitioner', 'admin')
	) OR EXISTS (
		SELECT 1 FROM "account_deletion_request"
		WHERE "status" NOT IN ('pending', 'processing', 'blocked', 'completed', 'failed')
	) OR EXISTS (
		SELECT 1 FROM "account_deletion_blocker"
		WHERE "resource_type" NOT IN ('booking', 'schedule')
	) OR EXISTS (
		SELECT 1 FROM "notification"
		WHERE "type" NOT IN ('account_update', 'verification_update', 'booking_update', 'booking_reminder', 'payment_update', 'refund_update', 'recurring_payment_failed', 'new_message', 'licence_expiry', 'test_completion', 'review_prompt')
	) THEN
		RAISE EXCEPTION 'Cannot add schema checks: existing role, deletion, blocker, or notification values are unsupported';
	END IF;

	IF EXISTS (
		SELECT 1 FROM "audit_log" a
		LEFT JOIN "user" u ON u."id" = a."actor_user_id"
		WHERE a."actor_user_id" IS NOT NULL AND u."id" IS NULL
	) OR EXISTS (
		SELECT 1 FROM "account_deletion_request" r
		LEFT JOIN "user" u ON u."id" = r."user_id"
		WHERE r."user_id" IS NOT NULL AND u."id" IS NULL
	) THEN
		RAISE EXCEPTION 'Cannot add user foreign keys: dangling user references exist';
	END IF;
END $$;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS vector;
--> statement-breakpoint
CREATE TABLE "booking" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid,
	"practitioner_id" uuid NOT NULL,
	"practitioner_service_id" uuid NOT NULL,
	"schedule_id" uuid,
	"schedule_period_id" uuid,
	"status" text DEFAULT 'held' NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"timezone_snapshot" text NOT NULL,
	"price_kobo" bigint NOT NULL,
	"currency" text DEFAULT 'NGN' NOT NULL,
	"hold_expires_at" timestamp with time zone,
	"confirmed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"cancel_reason_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_status_check" CHECK ("booking"."status" IN ('held', 'awaiting_payment', 'confirmed', 'cancelled', 'completed', 'no_show', 'technical_failure', 'needs_review')),
	CONSTRAINT "booking_time_check" CHECK ("booking"."ends_at" > "booking"."starts_at"),
	CONSTRAINT "booking_price_check" CHECK ("booking"."price_kobo" >= 0),
	CONSTRAINT "booking_currency_check" CHECK ("booking"."currency" = 'NGN')
);
--> statement-breakpoint
CREATE TABLE "booking_consent" (
	"booking_id" uuid PRIMARY KEY NOT NULL,
	"client_id" uuid,
	"terms_version" text NOT NULL,
	"refund_policy_version" text NOT NULL,
	"consented_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "booking_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"actor_id" uuid,
	"event_type" text NOT NULL,
	"from_status" text,
	"to_status" text,
	"reason_code" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_method" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" text DEFAULT 'paystack' NOT NULL,
	"authorization_ciphertext" text NOT NULL,
	"encryption_key_version" text NOT NULL,
	"last4" text,
	"expiry_month" smallint,
	"expiry_year" smallint,
	"status" text DEFAULT 'active' NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_method_provider_check" CHECK ("payment_method"."provider" = 'paystack'),
	CONSTRAINT "payment_method_status_check" CHECK ("payment_method"."status" IN ('active', 'revoked', 'expired')),
	CONSTRAINT "payment_method_last4_check" CHECK ("payment_method"."last4" IS NULL OR "payment_method"."last4" ~ '^[0-9]{4}$'),
	CONSTRAINT "payment_method_expiry_month_check" CHECK ("payment_method"."expiry_month" IS NULL OR "payment_method"."expiry_month" BETWEEN 1 AND 12)
);
--> statement-breakpoint
CREATE TABLE "recurring_schedule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid,
	"practitioner_id" uuid NOT NULL,
	"practitioner_service_id" uuid NOT NULL,
	"payment_method_id" uuid,
	"frequency" text NOT NULL,
	"weekday" smallint NOT NULL,
	"local_time" time NOT NULL,
	"timezone" text NOT NULL,
	"price_per_session_kobo" bigint NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"next_charge_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recurring_schedule_frequency_check" CHECK ("recurring_schedule"."frequency" IN ('weekly', 'fortnightly')),
	CONSTRAINT "recurring_schedule_weekday_check" CHECK ("recurring_schedule"."weekday" BETWEEN 0 AND 6),
	CONSTRAINT "recurring_schedule_price_check" CHECK ("recurring_schedule"."price_per_session_kobo" > 0),
	CONSTRAINT "recurring_schedule_status_check" CHECK ("recurring_schedule"."status" IN ('active', 'past_due', 'paused', 'frozen', 'cancelled')),
	CONSTRAINT "recurring_schedule_dates_check" CHECK ("recurring_schedule"."ends_on" IS NULL OR "recurring_schedule"."ends_on" >= "recurring_schedule"."starts_on")
);
--> statement-breakpoint
CREATE TABLE "recurring_schedule_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"schedule_id" uuid NOT NULL,
	"actor_id" uuid,
	"event_type" text NOT NULL,
	"from_status" text,
	"to_status" text,
	"effective_period_start" date,
	"reason_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recurring_schedule_period" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"schedule_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"charge_at" timestamp with time zone NOT NULL,
	"session_count" smallint NOT NULL,
	"amount_kobo" bigint NOT NULL,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"notice_sent_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"attempt_count" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recurring_schedule_period_dates_check" CHECK ("recurring_schedule_period"."period_end" > "recurring_schedule_period"."period_start"),
	CONSTRAINT "recurring_schedule_period_sessions_check" CHECK ("recurring_schedule_period"."session_count" > 0),
	CONSTRAINT "recurring_schedule_period_amount_check" CHECK ("recurring_schedule_period"."amount_kobo" > 0),
	CONSTRAINT "recurring_schedule_period_status_check" CHECK ("recurring_schedule_period"."status" IN ('scheduled', 'notified', 'pending', 'paid', 'past_due', 'cancelled')),
	CONSTRAINT "recurring_schedule_period_attempts_check" CHECK ("recurring_schedule_period"."attempt_count" BETWEEN 0 AND 3)
);
--> statement-breakpoint
CREATE TABLE "availability_exception" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"reason" text,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "availability_exception_kind_check" CHECK ("availability_exception"."kind" IN ('block', 'override')),
	CONSTRAINT "availability_exception_time_check" CHECK ("availability_exception"."ends_at" > "availability_exception"."starts_at")
);
--> statement-breakpoint
CREATE TABLE "availability_rule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"weekday" smallint NOT NULL,
	"start_local" time NOT NULL,
	"end_local" time NOT NULL,
	"timezone" text NOT NULL,
	"effective_from" date NOT NULL,
	"effective_until" date,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "availability_rule_weekday_check" CHECK ("availability_rule"."weekday" BETWEEN 0 AND 6),
	CONSTRAINT "availability_rule_time_check" CHECK ("availability_rule"."end_local" > "availability_rule"."start_local"),
	CONSTRAINT "availability_rule_effective_range_check" CHECK ("availability_rule"."effective_until" IS NULL OR "availability_rule"."effective_until" >= "availability_rule"."effective_from")
);
--> statement-breakpoint
CREATE TABLE "client_preference" (
	"client_id" uuid PRIMARY KEY NOT NULL,
	"need_codes" text[] DEFAULT '{}'::text[] NOT NULL,
	"language_codes" text[] DEFAULT '{}'::text[] NOT NULL,
	"session_formats" text[] DEFAULT '{}'::text[] NOT NULL,
	"preferred_weekdays" smallint[] DEFAULT '{}'::smallint[] NOT NULL,
	"budget_min_kobo" bigint,
	"budget_max_kobo" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "client_preference_budget_check" CHECK (("client_preference"."budget_min_kobo" IS NULL OR "client_preference"."budget_min_kobo" >= 0)
        AND ("client_preference"."budget_max_kobo" IS NULL OR "client_preference"."budget_max_kobo" >= 0)
        AND ("client_preference"."budget_min_kobo" IS NULL OR "client_preference"."budget_max_kobo" IS NULL OR "client_preference"."budget_min_kobo" <= "client_preference"."budget_max_kobo")),
	CONSTRAINT "client_preference_weekday_check" CHECK ("client_preference"."preferred_weekdays" <@ ARRAY[0, 1, 2, 3, 4, 5, 6]::smallint[])
);
--> statement-breakpoint
CREATE TABLE "client_preference_service" (
	"client_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	CONSTRAINT "client_preference_service_pk" PRIMARY KEY("client_id","service_id")
);
--> statement-breakpoint
CREATE TABLE "client_profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"contact_phone" text,
	"timezone" text DEFAULT 'Africa/Lagos' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evidence_document" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"document_type" text NOT NULL,
	"object_key" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"sha256" text NOT NULL,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "evidence_document_size_check" CHECK ("evidence_document"."size_bytes" BETWEEN 1 AND 10485760)
);
--> statement-breakpoint
CREATE TABLE "practitioner_invitation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"token_hash" text NOT NULL,
	"invited_by" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practitioner_language" (
	"practitioner_id" uuid NOT NULL,
	"language_code" text NOT NULL,
	CONSTRAINT "practitioner_language_pk" PRIMARY KEY("practitioner_id","language_code"),
	CONSTRAINT "practitioner_language_code_check" CHECK ("practitioner_language"."language_code" IN ('en', 'pcm', 'yo', 'ig', 'ha'))
);
--> statement-breakpoint
CREATE TABLE "practitioner_payout_account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"bank_code" text NOT NULL,
	"account_number_ciphertext" text NOT NULL,
	"encryption_key_version" text NOT NULL,
	"account_name" text NOT NULL,
	"paystack_recipient_code" text NOT NULL,
	"verified_at" timestamp with time zone NOT NULL,
	"payout_hold_until" timestamp with time zone,
	"updated_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practitioner_profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"profession" text NOT NULL,
	"bio" text,
	"status" text DEFAULT 'invited' NOT NULL,
	"licence_number" text,
	"licence_expires_on" date,
	"timezone" text DEFAULT 'Africa/Lagos' NOT NULL,
	"approved_at" timestamp with time zone,
	"next_review_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "practitioner_profile_status_check" CHECK ("practitioner_profile"."status" IN ('invited', 'pending', 'approved', 'suspended', 'expired', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "practitioner_service" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"service_id" uuid NOT NULL,
	"test_instrument_version_id" uuid,
	"fee_kobo" bigint NOT NULL,
	"duration_minutes" smallint NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "practitioner_service_fee_check" CHECK ("practitioner_service"."fee_kobo" > 0),
	CONSTRAINT "practitioner_service_duration_check" CHECK ("practitioner_service"."duration_minutes" > 0)
);
--> statement-breakpoint
CREATE TABLE "practitioner_specialty" (
	"practitioner_id" uuid NOT NULL,
	"specialty_id" uuid NOT NULL,
	CONSTRAINT "practitioner_specialty_pk" PRIMARY KEY("practitioner_id","specialty_id")
);
--> statement-breakpoint
CREATE TABLE "service" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"service_type" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_type_check" CHECK ("service"."service_type" IN ('psychology', 'occupational_therapy', 'online_test'))
);
--> statement-breakpoint
CREATE TABLE "service_pricing_policy" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"service_id" uuid NOT NULL,
	"minimum_fee_kobo" bigint NOT NULL,
	"maximum_fee_kobo" bigint NOT NULL,
	"commission_rate_bps" smallint NOT NULL,
	"effective_from" timestamp with time zone NOT NULL,
	"effective_until" timestamp with time zone,
	"updated_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_pricing_policy_fee_range_check" CHECK ("service_pricing_policy"."minimum_fee_kobo" > 0 AND "service_pricing_policy"."maximum_fee_kobo" >= "service_pricing_policy"."minimum_fee_kobo"),
	CONSTRAINT "service_pricing_policy_commission_check" CHECK ("service_pricing_policy"."commission_rate_bps" BETWEEN 0 AND 10000),
	CONSTRAINT "service_pricing_policy_effective_range_check" CHECK ("service_pricing_policy"."effective_until" IS NULL OR "service_pricing_policy"."effective_until" > "service_pricing_policy"."effective_from")
);
--> statement-breakpoint
CREATE TABLE "specialty" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "test_instrument" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"active_version_id" uuid,
	"status" text DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "test_instrument_status_check" CHECK ("test_instrument"."status" IN ('draft', 'active', 'retired'))
);
--> statement-breakpoint
CREATE TABLE "test_instrument_version" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"instrument_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"purpose" text NOT NULL,
	"preparation" text,
	"definition" jsonb NOT NULL,
	"scoring_version" text NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "test_instrument_version_positive" CHECK ("test_instrument_version"."version" > 0)
);
--> statement-breakpoint
CREATE TABLE "verification_checklist_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"profession" text NOT NULL,
	"checklist_version" text NOT NULL,
	"item_code" text NOT NULL,
	"label" text NOT NULL,
	"required" boolean NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_record" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"reviewer_id" uuid NOT NULL,
	"checklist_version" text NOT NULL,
	"decision" text NOT NULL,
	"reason" text NOT NULL,
	"licence_expires_on" date,
	"next_review_on" date,
	"decided_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "verification_record_decision_check" CHECK ("verification_record"."decision" IN ('approved', 'more_evidence_requested', 'rejected', 'suspended', 'reactivated'))
);
--> statement-breakpoint
CREATE TABLE "verification_record_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"verification_record_id" uuid NOT NULL,
	"checklist_item_id" uuid NOT NULL,
	"evidence_document_id" uuid,
	"result" text NOT NULL,
	"review_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "verification_record_item_result_check" CHECK ("verification_record_item"."result" IN ('verified', 'missing', 'rejected', 'not_applicable'))
);
--> statement-breakpoint
CREATE TABLE "notification_delivery" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"notification_id" uuid,
	"invitation_id" uuid,
	"user_id" uuid,
	"channel" text NOT NULL,
	"template_key" text NOT NULL,
	"provider" text NOT NULL,
	"provider_message_id" text,
	"status" text DEFAULT 'queued' NOT NULL,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"next_attempt_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"failure_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_delivery_target_check" CHECK ((
        ("notification_delivery"."notification_id" IS NOT NULL AND "notification_delivery"."invitation_id" IS NULL AND "notification_delivery"."user_id" IS NOT NULL)
        OR
        ("notification_delivery"."notification_id" IS NULL AND "notification_delivery"."invitation_id" IS NOT NULL AND "notification_delivery"."channel" = 'email' AND "notification_delivery"."user_id" IS NULL)
      )),
	CONSTRAINT "notification_delivery_channel_check" CHECK ("notification_delivery"."channel" IN ('email', 'in_app')),
	CONSTRAINT "notification_delivery_status_check" CHECK ("notification_delivery"."status" IN ('queued', 'sent', 'failed', 'suppressed'))
);
--> statement-breakpoint
CREATE TABLE "notification_preference" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"notification_type" text NOT NULL,
	"channel" text NOT NULL,
	"enabled" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_preference_type_check" CHECK ("notification_preference"."notification_type" IN ('account_update', 'verification_update', 'booking_update', 'booking_reminder', 'payment_update', 'refund_update', 'recurring_payment_failed', 'new_message', 'licence_expiry', 'test_completion', 'review_prompt')),
	CONSTRAINT "notification_preference_channel_check" CHECK ("notification_preference"."channel" IN ('email', 'in_app'))
);
--> statement-breakpoint
CREATE TABLE "idempotency_record" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scope" text NOT NULL,
	"actor_hash" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"request_sha256" text NOT NULL,
	"response_status" integer,
	"response_payload" jsonb,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "idempotency_record_status_check" CHECK ("idempotency_record"."response_status" IS NULL OR "idempotency_record"."response_status" BETWEEN 100 AND 599)
);
--> statement-breakpoint
CREATE TABLE "outbox_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_type" text NOT NULL,
	"aggregate_type" text NOT NULL,
	"aggregate_id" uuid NOT NULL,
	"dedupe_key" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"available_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"last_error_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "outbox_event_status_check" CHECK ("outbox_event"."status" IN ('pending', 'published', 'failed')),
	CONSTRAINT "outbox_event_attempt_count_check" CHECK ("outbox_event"."attempt_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "reconciliation_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"payment_id" uuid,
	"payout_id" uuid,
	"provider_reference" text,
	"internal_amount_kobo" bigint,
	"provider_amount_kobo" bigint,
	"result" text NOT NULL,
	"resolved_at" timestamp with time zone,
	"resolution_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reconciliation_item_target_check" CHECK (NOT ("reconciliation_item"."payment_id" IS NOT NULL AND "reconciliation_item"."payout_id" IS NOT NULL)),
	CONSTRAINT "reconciliation_item_result_check" CHECK ("reconciliation_item"."result" IN ('matched', 'missing_internal', 'missing_provider', 'amount_mismatch', 'status_mismatch'))
);
--> statement-breakpoint
CREATE TABLE "reconciliation_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"business_date" date NOT NULL,
	"run_number" integer NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reconciliation_run_number_check" CHECK ("reconciliation_run"."run_number" > 0),
	CONSTRAINT "reconciliation_run_status_check" CHECK ("reconciliation_run"."status" IN ('running', 'completed', 'mismatch', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "webhook_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"provider_event_id" text NOT NULL,
	"event_type" text NOT NULL,
	"provider_reference" text,
	"payload_sha256" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	"status" text DEFAULT 'received' NOT NULL,
	"failure_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "webhook_event_status_check" CHECK ("webhook_event"."status" IN ('received', 'processing', 'processed', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "payment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid,
	"schedule_period_id" uuid,
	"kind" text NOT NULL,
	"provider" text DEFAULT 'paystack' NOT NULL,
	"provider_reference" text,
	"amount_kobo" bigint NOT NULL,
	"currency" text DEFAULT 'NGN' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"idempotency_key" text NOT NULL,
	"verified_at" timestamp with time zone,
	"succeeded_at" timestamp with time zone,
	"failed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_kind_check" CHECK ("payment"."kind" IN ('single_booking', 'recurring_period', 'past_due_period')),
	CONSTRAINT "payment_provider_check" CHECK ("payment"."provider" = 'paystack'),
	CONSTRAINT "payment_period_kind_check" CHECK ((
        ("payment"."kind" = 'single_booking' AND "payment"."schedule_period_id" IS NULL)
        OR
        ("payment"."kind" IN ('recurring_period', 'past_due_period') AND "payment"."schedule_period_id" IS NOT NULL)
      )),
	CONSTRAINT "payment_amount_check" CHECK ("payment"."amount_kobo" > 0),
	CONSTRAINT "payment_currency_check" CHECK ("payment"."currency" = 'NGN'),
	CONSTRAINT "payment_status_check" CHECK ("payment"."status" IN ('pending', 'succeeded', 'failed', 'partially_refunded', 'refunded'))
);
--> statement-breakpoint
CREATE TABLE "payment_allocation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid NOT NULL,
	"booking_id" uuid NOT NULL,
	"amount_kobo" bigint NOT NULL,
	"commission_kobo" bigint NOT NULL,
	"practitioner_share_kobo" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_allocation_amount_check" CHECK ("payment_allocation"."amount_kobo" > 0),
	CONSTRAINT "payment_allocation_commission_check" CHECK ("payment_allocation"."commission_kobo" >= 0),
	CONSTRAINT "payment_allocation_practitioner_share_check" CHECK ("payment_allocation"."practitioner_share_kobo" >= 0),
	CONSTRAINT "payment_allocation_reconcile_check" CHECK ("payment_allocation"."amount_kobo" = "payment_allocation"."commission_kobo" + "payment_allocation"."practitioner_share_kobo")
);
--> statement-breakpoint
CREATE TABLE "payment_attempt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid NOT NULL,
	"attempt_number" smallint NOT NULL,
	"idempotency_key" text NOT NULL,
	"provider_reference" text,
	"status" text NOT NULL,
	"decline_code" text,
	"retryable" boolean,
	"attempted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_attempt_number_check" CHECK ("payment_attempt"."attempt_number" > 0),
	CONSTRAINT "payment_attempt_status_check" CHECK ("payment_attempt"."status" IN ('pending', 'succeeded', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "payment_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"from_status" text,
	"to_status" text,
	"provider_reference" text,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_event_source_check" CHECK ("payment_event"."source" IN ('api', 'webhook', 'reconciliation', 'admin'))
);
--> statement-breakpoint
CREATE TABLE "refund" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"refund_request_id" uuid NOT NULL,
	"payment_id" uuid NOT NULL,
	"amount_kobo" bigint NOT NULL,
	"provider_reference" text,
	"idempotency_key" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"processed_at" timestamp with time zone,
	"failure_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refund_amount_check" CHECK ("refund"."amount_kobo" > 0),
	CONSTRAINT "refund_status_check" CHECK ("refund"."status" IN ('pending', 'processed', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "refund_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"refund_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"from_status" text,
	"to_status" text,
	"provider_reference" text,
	"source" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refund_event_source_check" CHECK ("refund_event"."source" IN ('api', 'webhook', 'reconciliation', 'admin'))
);
--> statement-breakpoint
CREATE TABLE "refund_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid NOT NULL,
	"booking_id" uuid,
	"requested_by" uuid,
	"reason_code" text NOT NULL,
	"reason_text" text,
	"status" text DEFAULT 'requested' NOT NULL,
	"decided_by" uuid,
	"decision_reason" text,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refund_request_status_check" CHECK ("refund_request"."status" IN ('requested', 'approved', 'declined', 'processed', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "earning_ledger_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"booking_id" uuid,
	"refund_id" uuid,
	"entry_type" text NOT NULL,
	"amount_kobo" bigint NOT NULL,
	"refund_window_days" smallint,
	"available_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "earning_ledger_entry_type_check" CHECK ("earning_ledger_entry"."entry_type" IN ('session_share', 'refund_reversal', 'post_payout_debt', 'debt_repayment', 'correction')),
	CONSTRAINT "earning_ledger_entry_amount_check" CHECK ("earning_ledger_entry"."amount_kobo" <> 0),
	CONSTRAINT "earning_ledger_refund_window_check" CHECK ("earning_ledger_entry"."refund_window_days" IS NULL OR "earning_ledger_entry"."refund_window_days" BETWEEN 1 AND 7)
);
--> statement-breakpoint
CREATE TABLE "earning_stage" (
	"earning_entry_id" uuid PRIMARY KEY NOT NULL,
	"stage" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "earning_stage_value_check" CHECK ("earning_stage"."stage" IN ('upcoming', 'in_refund_window', 'available', 'paid_out', 'reversed', 'owed'))
);
--> statement-breakpoint
CREATE TABLE "earning_stage_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"earning_entry_id" uuid NOT NULL,
	"from_stage" text,
	"to_stage" text NOT NULL,
	"reason_code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "earning_stage_event_to_check" CHECK ("earning_stage_event"."to_stage" IN ('upcoming', 'in_refund_window', 'available', 'paid_out', 'reversed', 'owed')),
	CONSTRAINT "earning_stage_event_from_check" CHECK ("earning_stage_event"."from_stage" IS NULL OR "earning_stage_event"."from_stage" IN ('upcoming', 'in_refund_window', 'available', 'paid_out', 'reversed', 'owed'))
);
--> statement-breakpoint
CREATE TABLE "payout" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"amount_kobo" bigint NOT NULL,
	"currency" text DEFAULT 'NGN' NOT NULL,
	"status" text DEFAULT 'requested' NOT NULL,
	"trigger" text NOT NULL,
	"provider_transfer_reference" text,
	"idempotency_key" text NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	"failure_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payout_amount_check" CHECK ("payout"."amount_kobo" > 0),
	CONSTRAINT "payout_currency_check" CHECK ("payout"."currency" = 'NGN'),
	CONSTRAINT "payout_status_check" CHECK ("payout"."status" IN ('requested', 'processing', 'paid', 'failed')),
	CONSTRAINT "payout_trigger_check" CHECK ("payout"."trigger" IN ('manual', 'weekly_auto'))
);
--> statement-breakpoint
CREATE TABLE "payout_allocation" (
	"payout_id" uuid NOT NULL,
	"earning_entry_id" uuid NOT NULL,
	"amount_kobo" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payout_allocation_pk" PRIMARY KEY("payout_id","earning_entry_id"),
	CONSTRAINT "payout_allocation_amount_check" CHECK ("payout_allocation"."amount_kobo" <> 0)
);
--> statement-breakpoint
CREATE TABLE "payout_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payout_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"from_status" text,
	"to_status" text,
	"provider_reference" text,
	"reason_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payout_policy" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"refund_window_days" smallint NOT NULL,
	"minimum_payout_kobo" bigint NOT NULL,
	"daily_payout_cap_kobo" bigint NOT NULL,
	"effective_from" timestamp with time zone NOT NULL,
	"effective_until" timestamp with time zone,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payout_policy_refund_window_check" CHECK ("payout_policy"."refund_window_days" BETWEEN 1 AND 7),
	CONSTRAINT "payout_policy_minimum_check" CHECK ("payout_policy"."minimum_payout_kobo" > 0),
	CONSTRAINT "payout_policy_daily_cap_check" CHECK ("payout_policy"."daily_payout_cap_kobo" > 0),
	CONSTRAINT "payout_policy_effective_range_check" CHECK ("payout_policy"."effective_until" IS NULL OR "payout_policy"."effective_until" > "payout_policy"."effective_from")
);
--> statement-breakpoint
CREATE TABLE "payout_preference" (
	"practitioner_id" uuid PRIMARY KEY NOT NULL,
	"auto_payout_enabled" boolean DEFAULT false NOT NULL,
	"weekday" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payout_preference_weekday_check" CHECK ("payout_preference"."weekday" IS NULL OR "payout_preference"."weekday" BETWEEN 0 AND 6),
	CONSTRAINT "payout_preference_auto_weekday_check" CHECK ("payout_preference"."auto_payout_enabled" = false OR "payout_preference"."weekday" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "ai_consent" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"consent_version" text NOT NULL,
	"status" text NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_consent_status_check" CHECK ("ai_consent"."status" IN ('granted', 'withdrawn'))
);
--> statement-breakpoint
CREATE TABLE "ai_runtime_setting" (
	"id" smallint PRIMARY KEY DEFAULT 1 NOT NULL,
	"recommendations_enabled" boolean DEFAULT false NOT NULL,
	"daily_user_limit" smallint DEFAULT 5 NOT NULL,
	"monthly_budget_kobo" bigint NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_runtime_setting_singleton_check" CHECK ("ai_runtime_setting"."id" = 1),
	CONSTRAINT "ai_runtime_setting_daily_limit_check" CHECK ("ai_runtime_setting"."daily_user_limit" > 0)
);
--> statement-breakpoint
CREATE TABLE "ai_usage_daily" (
	"client_id" uuid NOT NULL,
	"usage_date" date NOT NULL,
	"request_count" smallint DEFAULT 0 NOT NULL,
	"estimated_cost_kobo" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ai_usage_daily_pk" PRIMARY KEY("client_id","usage_date"),
	CONSTRAINT "ai_usage_daily_count_check" CHECK ("ai_usage_daily"."request_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "practitioner_embedding" (
	"practitioner_id" uuid PRIMARY KEY NOT NULL,
	"embedding" vector(768) NOT NULL,
	"model_version" text NOT NULL,
	"source_profile_updated_at" timestamp with time zone NOT NULL,
	"embedded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recommendation_candidate" (
	"run_id" uuid NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"rank" smallint NOT NULL,
	"score_components" jsonb NOT NULL,
	"reason_codes" text[] NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recommendation_candidate_pk" PRIMARY KEY("run_id","practitioner_id"),
	CONSTRAINT "recommendation_candidate_rank_check" CHECK ("recommendation_candidate"."rank" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE TABLE "recommendation_report" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"run_id" uuid NOT NULL,
	"client_id" uuid,
	"practitioner_id" uuid NOT NULL,
	"reason_code" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"reviewed_by" uuid,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recommendation_report_status_check" CHECK ("recommendation_report"."status" IN ('open', 'reviewed', 'resolved'))
);
--> statement-breakpoint
CREATE TABLE "recommendation_run" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"needs" jsonb NOT NULL,
	"model_version" text NOT NULL,
	"prompt_version" text NOT NULL,
	"ranking_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"client_id" uuid,
	"practitioner_id" uuid NOT NULL,
	"rating" smallint NOT NULL,
	"body" text,
	"status" text DEFAULT 'published' NOT NULL,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"edited_until" timestamp with time zone NOT NULL,
	"text_deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "review_rating_check" CHECK ("review"."rating" BETWEEN 1 AND 10),
	CONSTRAINT "review_body_length_check" CHECK ("review"."body" IS NULL OR char_length("review"."body") <= 1000),
	CONSTRAINT "review_status_check" CHECK ("review"."status" IN ('published', 'text_hidden', 'removed_fraud'))
);
--> statement-breakpoint
CREATE TABLE "review_moderation_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"review_id" uuid NOT NULL,
	"admin_id" uuid NOT NULL,
	"action" text NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "review_moderation_action_check" CHECK ("review_moderation_event"."action" IN ('hide_text', 'restore_text', 'confirm_fraud'))
);
--> statement-breakpoint
CREATE TABLE "review_report" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"review_id" uuid NOT NULL,
	"reported_by" uuid,
	"reason_code" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "review_report_status_check" CHECK ("review_report"."status" IN ('open', 'reviewed', 'actioned', 'dismissed'))
);
--> statement-breakpoint
CREATE TABLE "attendance_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"room_id" uuid NOT NULL,
	"provider_event_id" text NOT NULL,
	"participant_role" text NOT NULL,
	"event_type" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attendance_event_role_check" CHECK ("attendance_event"."participant_role" IN ('client', 'practitioner')),
	CONSTRAINT "attendance_event_type_check" CHECK ("attendance_event"."event_type" IN ('joined', 'left'))
);
--> statement-breakpoint
CREATE TABLE "conversation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"client_id" uuid NOT NULL,
	"practitioner_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversation_booking" (
	"conversation_id" uuid NOT NULL,
	"booking_id" uuid NOT NULL,
	CONSTRAINT "conversation_booking_pk" PRIMARY KEY("conversation_id","booking_id")
);
--> statement-breakpoint
CREATE TABLE "message" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"sender_id" uuid,
	"client_message_id" uuid NOT NULL,
	"body" text NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "message_report" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_id" uuid NOT NULL,
	"reported_by" uuid,
	"reason_code" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"reviewed_by" uuid,
	"resolution_note" text,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "message_report_status_check" CHECK ("message_report"."status" IN ('open', 'reviewed', 'actioned', 'dismissed'))
);
--> statement-breakpoint
CREATE TABLE "session_outcome" (
	"booking_id" uuid PRIMARY KEY NOT NULL,
	"outcome" text NOT NULL,
	"decided_by" text NOT NULL,
	"reviewed_by" uuid,
	"reason_code" text,
	"decided_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_outcome_value_check" CHECK ("session_outcome"."outcome" IN ('completed', 'client_no_show', 'practitioner_no_show', 'technical_failure', 'needs_review')),
	CONSTRAINT "session_outcome_decider_check" CHECK ("session_outcome"."decided_by" IN ('system', 'admin'))
);
--> statement-breakpoint
CREATE TABLE "video_room" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"provider" text DEFAULT 'daily' NOT NULL,
	"provider_room_name" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone,
	"failure_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "video_room_provider_check" CHECK ("video_room"."provider" = 'daily'),
	CONSTRAINT "video_room_status_check" CHECK ("video_room"."status" IN ('pending', 'ready', 'failed', 'expired'))
);
--> statement-breakpoint
CREATE TABLE "certificate" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"certificate_code" text NOT NULL,
	"object_key" text NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practitioner_test_approval" (
	"practitioner_id" uuid NOT NULL,
	"instrument_id" uuid NOT NULL,
	"approved_by" uuid NOT NULL,
	"approved_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "practitioner_test_approval_pk" PRIMARY KEY("practitioner_id","instrument_id")
);
--> statement-breakpoint
CREATE TABLE "test_answer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"attempt_id" uuid NOT NULL,
	"question_code" text NOT NULL,
	"answer_value" jsonb NOT NULL,
	"saved_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "test_attempt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"instrument_version_id" uuid NOT NULL,
	"client_id" uuid NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"score" jsonb,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"submitted_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"scored_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "test_attempt_status_check" CHECK ("test_attempt"."status" IN ('open', 'submitted', 'completed', 'expired'))
);
--> statement-breakpoint
CREATE TABLE "test_consent" (
	"attempt_id" uuid PRIMARY KEY NOT NULL,
	"client_id" uuid,
	"consent_version" text NOT NULL,
	"consented_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "user_email_unique";--> statement-breakpoint
DROP INDEX "notification_user_created_at_idx";--> statement-breakpoint
ALTER TABLE "account_deletion_blocker" DROP CONSTRAINT "account_deletion_blocker_user_id_user_id_fk";--> statement-breakpoint
ALTER TABLE "auth_token" DROP CONSTRAINT "auth_token_user_id_user_id_fk";--> statement-breakpoint
ALTER TABLE "session" DROP CONSTRAINT "session_user_id_user_id_fk";--> statement-breakpoint
ALTER TABLE "notification" DROP CONSTRAINT "notification_user_id_user_id_fk";--> statement-breakpoint
ALTER TABLE "audit_log" ALTER COLUMN "id" SET DATA TYPE uuid USING "id"::uuid;--> statement-breakpoint
ALTER TABLE "audit_log" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "audit_log" ALTER COLUMN "actor_user_id" SET DATA TYPE uuid USING "actor_user_id"::uuid;--> statement-breakpoint
ALTER TABLE "account_deletion_blocker" ALTER COLUMN "id" SET DATA TYPE uuid USING "id"::uuid;--> statement-breakpoint
ALTER TABLE "account_deletion_blocker" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "account_deletion_blocker" ALTER COLUMN "user_id" SET DATA TYPE uuid USING "user_id"::uuid;--> statement-breakpoint
ALTER TABLE "account_deletion_blocker" ALTER COLUMN "resource_id" SET DATA TYPE uuid USING "resource_id"::uuid;--> statement-breakpoint
ALTER TABLE "account_deletion_request" ALTER COLUMN "id" SET DATA TYPE uuid USING "id"::uuid;--> statement-breakpoint
ALTER TABLE "account_deletion_request" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "account_deletion_request" ALTER COLUMN "user_id" SET DATA TYPE uuid USING "user_id"::uuid;--> statement-breakpoint
ALTER TABLE "auth_token" ALTER COLUMN "user_id" SET DATA TYPE uuid USING "user_id"::uuid;--> statement-breakpoint
ALTER TABLE "session" ALTER COLUMN "user_id" SET DATA TYPE uuid USING "user_id"::uuid;--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "id" SET DATA TYPE uuid USING "id"::uuid;--> statement-breakpoint
ALTER TABLE "user" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "notification" ALTER COLUMN "id" SET DATA TYPE uuid USING "id"::uuid;--> statement-breakpoint
ALTER TABLE "notification" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "notification" ALTER COLUMN "user_id" SET DATA TYPE uuid USING "user_id"::uuid;--> statement-breakpoint
ALTER TABLE "audit_log" ADD COLUMN "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "account_deletion_request" ADD COLUMN "failure_code" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "status" text DEFAULT 'active' NOT NULL;--> statement-breakpoint
UPDATE "user" SET "status" = 'deletion_pending' WHERE "deletion_requested_at" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "notification" ADD COLUMN "template_key" text;--> statement-breakpoint
UPDATE "notification" SET "template_key" = "type";--> statement-breakpoint
ALTER TABLE "notification" ALTER COLUMN "template_key" SET DEFAULT 'account_update';--> statement-breakpoint
ALTER TABLE "notification" ALTER COLUMN "template_key" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "account_deletion_blocker" ADD CONSTRAINT "account_deletion_blocker_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_token" ADD CONSTRAINT "auth_token_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_practitioner_service_id_practitioner_service_id_fk" FOREIGN KEY ("practitioner_service_id") REFERENCES "public"."practitioner_service"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_schedule_id_recurring_schedule_id_fk" FOREIGN KEY ("schedule_id") REFERENCES "public"."recurring_schedule"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_schedule_period_id_recurring_schedule_period_id_fk" FOREIGN KEY ("schedule_period_id") REFERENCES "public"."recurring_schedule_period"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_consent" ADD CONSTRAINT "booking_consent_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_consent" ADD CONSTRAINT "booking_consent_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_event" ADD CONSTRAINT "booking_event_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "booking_event" ADD CONSTRAINT "booking_event_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_method" ADD CONSTRAINT "payment_method_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_schedule" ADD CONSTRAINT "recurring_schedule_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_schedule" ADD CONSTRAINT "recurring_schedule_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_schedule" ADD CONSTRAINT "recurring_schedule_practitioner_service_id_practitioner_service_id_fk" FOREIGN KEY ("practitioner_service_id") REFERENCES "public"."practitioner_service"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_schedule" ADD CONSTRAINT "recurring_schedule_payment_method_id_payment_method_id_fk" FOREIGN KEY ("payment_method_id") REFERENCES "public"."payment_method"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_schedule_event" ADD CONSTRAINT "recurring_schedule_event_schedule_id_recurring_schedule_id_fk" FOREIGN KEY ("schedule_id") REFERENCES "public"."recurring_schedule"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_schedule_event" ADD CONSTRAINT "recurring_schedule_event_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_schedule_period" ADD CONSTRAINT "recurring_schedule_period_schedule_id_recurring_schedule_id_fk" FOREIGN KEY ("schedule_id") REFERENCES "public"."recurring_schedule"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "availability_exception" ADD CONSTRAINT "availability_exception_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "availability_exception" ADD CONSTRAINT "availability_exception_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "availability_rule" ADD CONSTRAINT "availability_rule_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_preference" ADD CONSTRAINT "client_preference_client_id_client_profile_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."client_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_preference_service" ADD CONSTRAINT "client_preference_service_client_id_client_profile_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."client_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_preference_service" ADD CONSTRAINT "client_preference_service_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "client_profile" ADD CONSTRAINT "client_profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evidence_document" ADD CONSTRAINT "evidence_document_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_invitation" ADD CONSTRAINT "practitioner_invitation_invited_by_user_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_language" ADD CONSTRAINT "practitioner_language_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_payout_account" ADD CONSTRAINT "practitioner_payout_account_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_payout_account" ADD CONSTRAINT "practitioner_payout_account_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_profile" ADD CONSTRAINT "practitioner_profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_service" ADD CONSTRAINT "practitioner_service_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_service" ADD CONSTRAINT "practitioner_service_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_service" ADD CONSTRAINT "practitioner_service_test_instrument_version_id_test_instrument_version_id_fk" FOREIGN KEY ("test_instrument_version_id") REFERENCES "public"."test_instrument_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_specialty" ADD CONSTRAINT "practitioner_specialty_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_specialty" ADD CONSTRAINT "practitioner_specialty_specialty_id_specialty_id_fk" FOREIGN KEY ("specialty_id") REFERENCES "public"."specialty"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_pricing_policy" ADD CONSTRAINT "service_pricing_policy_service_id_service_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."service"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_pricing_policy" ADD CONSTRAINT "service_pricing_policy_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_instrument" ADD CONSTRAINT "test_instrument_active_version_id_test_instrument_version_id_fk" FOREIGN KEY ("active_version_id") REFERENCES "public"."test_instrument_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_instrument_version" ADD CONSTRAINT "test_instrument_version_instrument_id_test_instrument_id_fk" FOREIGN KEY ("instrument_id") REFERENCES "public"."test_instrument"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_record" ADD CONSTRAINT "verification_record_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_record" ADD CONSTRAINT "verification_record_reviewer_id_user_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_record_item" ADD CONSTRAINT "verification_record_item_verification_record_id_verification_record_id_fk" FOREIGN KEY ("verification_record_id") REFERENCES "public"."verification_record"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_record_item" ADD CONSTRAINT "verification_record_item_checklist_item_id_verification_checklist_item_id_fk" FOREIGN KEY ("checklist_item_id") REFERENCES "public"."verification_checklist_item"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_record_item" ADD CONSTRAINT "verification_record_item_evidence_document_id_evidence_document_id_fk" FOREIGN KEY ("evidence_document_id") REFERENCES "public"."evidence_document"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_delivery" ADD CONSTRAINT "notification_delivery_invitation_id_practitioner_invitation_id_fk" FOREIGN KEY ("invitation_id") REFERENCES "public"."practitioner_invitation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_delivery" ADD CONSTRAINT "notification_delivery_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_delivery" ADD CONSTRAINT "notification_delivery_notification_user_fk" FOREIGN KEY ("notification_id","user_id") REFERENCES "public"."notification"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preference" ADD CONSTRAINT "notification_preference_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_item" ADD CONSTRAINT "reconciliation_item_run_id_reconciliation_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."reconciliation_run"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_item" ADD CONSTRAINT "reconciliation_item_payment_id_payment_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payment"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reconciliation_item" ADD CONSTRAINT "reconciliation_item_payout_id_payout_id_fk" FOREIGN KEY ("payout_id") REFERENCES "public"."payout"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_schedule_period_id_recurring_schedule_period_id_fk" FOREIGN KEY ("schedule_period_id") REFERENCES "public"."recurring_schedule_period"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_allocation" ADD CONSTRAINT "payment_allocation_payment_id_payment_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payment"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_allocation" ADD CONSTRAINT "payment_allocation_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_attempt" ADD CONSTRAINT "payment_attempt_payment_id_payment_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payment"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_event" ADD CONSTRAINT "payment_event_payment_id_payment_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payment"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund" ADD CONSTRAINT "refund_refund_request_id_refund_request_id_fk" FOREIGN KEY ("refund_request_id") REFERENCES "public"."refund_request"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund" ADD CONSTRAINT "refund_payment_id_payment_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payment"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_event" ADD CONSTRAINT "refund_event_refund_id_refund_id_fk" FOREIGN KEY ("refund_id") REFERENCES "public"."refund"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_request" ADD CONSTRAINT "refund_request_payment_id_payment_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payment"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_request" ADD CONSTRAINT "refund_request_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_request" ADD CONSTRAINT "refund_request_requested_by_user_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refund_request" ADD CONSTRAINT "refund_request_decided_by_user_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "earning_ledger_entry" ADD CONSTRAINT "earning_ledger_entry_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "earning_ledger_entry" ADD CONSTRAINT "earning_ledger_entry_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "earning_ledger_entry" ADD CONSTRAINT "earning_ledger_entry_refund_id_refund_id_fk" FOREIGN KEY ("refund_id") REFERENCES "public"."refund"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "earning_stage" ADD CONSTRAINT "earning_stage_earning_entry_id_earning_ledger_entry_id_fk" FOREIGN KEY ("earning_entry_id") REFERENCES "public"."earning_ledger_entry"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "earning_stage_event" ADD CONSTRAINT "earning_stage_event_earning_entry_id_earning_ledger_entry_id_fk" FOREIGN KEY ("earning_entry_id") REFERENCES "public"."earning_ledger_entry"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payout" ADD CONSTRAINT "payout_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payout_allocation" ADD CONSTRAINT "payout_allocation_payout_id_payout_id_fk" FOREIGN KEY ("payout_id") REFERENCES "public"."payout"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payout_allocation" ADD CONSTRAINT "payout_allocation_earning_entry_id_earning_ledger_entry_id_fk" FOREIGN KEY ("earning_entry_id") REFERENCES "public"."earning_ledger_entry"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payout_event" ADD CONSTRAINT "payout_event_payout_id_payout_id_fk" FOREIGN KEY ("payout_id") REFERENCES "public"."payout"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payout_policy" ADD CONSTRAINT "payout_policy_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payout_preference" ADD CONSTRAINT "payout_preference_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_consent" ADD CONSTRAINT "ai_consent_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_runtime_setting" ADD CONSTRAINT "ai_runtime_setting_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_usage_daily" ADD CONSTRAINT "ai_usage_daily_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_embedding" ADD CONSTRAINT "practitioner_embedding_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_candidate" ADD CONSTRAINT "recommendation_candidate_run_id_recommendation_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."recommendation_run"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_candidate" ADD CONSTRAINT "recommendation_candidate_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_report" ADD CONSTRAINT "recommendation_report_run_id_recommendation_run_id_fk" FOREIGN KEY ("run_id") REFERENCES "public"."recommendation_run"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_report" ADD CONSTRAINT "recommendation_report_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_report" ADD CONSTRAINT "recommendation_report_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_report" ADD CONSTRAINT "recommendation_report_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recommendation_run" ADD CONSTRAINT "recommendation_run_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_moderation_event" ADD CONSTRAINT "review_moderation_event_review_id_review_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."review"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_moderation_event" ADD CONSTRAINT "review_moderation_event_admin_id_user_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_report" ADD CONSTRAINT "review_report_review_id_review_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."review"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_report" ADD CONSTRAINT "review_report_reported_by_user_id_fk" FOREIGN KEY ("reported_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance_event" ADD CONSTRAINT "attendance_event_room_id_video_room_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."video_room"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation" ADD CONSTRAINT "conversation_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation" ADD CONSTRAINT "conversation_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_booking" ADD CONSTRAINT "conversation_booking_conversation_id_conversation_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "conversation_booking" ADD CONSTRAINT "conversation_booking_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message" ADD CONSTRAINT "message_conversation_id_conversation_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message" ADD CONSTRAINT "message_sender_id_user_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_report" ADD CONSTRAINT "message_report_message_id_message_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."message"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_report" ADD CONSTRAINT "message_report_reported_by_user_id_fk" FOREIGN KEY ("reported_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_report" ADD CONSTRAINT "message_report_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_outcome" ADD CONSTRAINT "session_outcome_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_outcome" ADD CONSTRAINT "session_outcome_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_room" ADD CONSTRAINT "video_room_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "certificate" ADD CONSTRAINT "certificate_attempt_id_test_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."test_attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_test_approval" ADD CONSTRAINT "practitioner_test_approval_practitioner_id_practitioner_profile_id_fk" FOREIGN KEY ("practitioner_id") REFERENCES "public"."practitioner_profile"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_test_approval" ADD CONSTRAINT "practitioner_test_approval_instrument_id_test_instrument_id_fk" FOREIGN KEY ("instrument_id") REFERENCES "public"."test_instrument"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practitioner_test_approval" ADD CONSTRAINT "practitioner_test_approval_approved_by_user_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_answer" ADD CONSTRAINT "test_answer_attempt_id_test_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."test_attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_attempt" ADD CONSTRAINT "test_attempt_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_attempt" ADD CONSTRAINT "test_attempt_instrument_version_id_test_instrument_version_id_fk" FOREIGN KEY ("instrument_version_id") REFERENCES "public"."test_instrument_version"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_attempt" ADD CONSTRAINT "test_attempt_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_consent" ADD CONSTRAINT "test_consent_attempt_id_test_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."test_attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_consent" ADD CONSTRAINT "test_consent_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_client_start_idx" ON "booking" USING btree ("client_id","starts_at");--> statement-breakpoint
CREATE INDEX "booking_practitioner_start_idx" ON "booking" USING btree ("practitioner_id","starts_at");--> statement-breakpoint
CREATE INDEX "booking_schedule_period_idx" ON "booking" USING btree ("schedule_period_id");--> statement-breakpoint
CREATE INDEX "booking_hold_expiry_idx" ON "booking" USING btree ("hold_expires_at") WHERE "booking"."status" = 'held';--> statement-breakpoint
CREATE INDEX "booking_event_booking_time_idx" ON "booking_event" USING btree ("booking_id","occurred_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "payment_method_user_status_idx" ON "payment_method" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "recurring_schedule_client_status_idx" ON "recurring_schedule" USING btree ("client_id","status");--> statement-breakpoint
CREATE INDEX "recurring_schedule_event_schedule_time_idx" ON "recurring_schedule_event" USING btree ("schedule_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "recurring_schedule_period_start_unique" ON "recurring_schedule_period" USING btree ("schedule_id","period_start");--> statement-breakpoint
CREATE INDEX "recurring_schedule_period_status_charge_idx" ON "recurring_schedule_period" USING btree ("status","charge_at");--> statement-breakpoint
CREATE INDEX "availability_exception_practitioner_time_idx" ON "availability_exception" USING btree ("practitioner_id","starts_at","ends_at");--> statement-breakpoint
CREATE INDEX "availability_rule_practitioner_weekday_idx" ON "availability_rule" USING btree ("practitioner_id","weekday","active");--> statement-breakpoint
CREATE UNIQUE INDEX "client_profile_user_id_unique" ON "client_profile" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "evidence_document_object_key_unique" ON "evidence_document" USING btree ("object_key");--> statement-breakpoint
CREATE UNIQUE INDEX "practitioner_invitation_token_hash_unique" ON "practitioner_invitation" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "practitioner_invitation_email_idx" ON "practitioner_invitation" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "practitioner_payout_account_practitioner_unique" ON "practitioner_payout_account" USING btree ("practitioner_id");--> statement-breakpoint
CREATE UNIQUE INDEX "practitioner_payout_account_recipient_unique" ON "practitioner_payout_account" USING btree ("paystack_recipient_code");--> statement-breakpoint
CREATE UNIQUE INDEX "practitioner_profile_user_id_unique" ON "practitioner_profile" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "practitioner_service_unique" ON "practitioner_service" USING btree ("practitioner_id","service_id");--> statement-breakpoint
CREATE UNIQUE INDEX "service_code_unique" ON "service" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "service_pricing_policy_effective_unique" ON "service_pricing_policy" USING btree ("service_id","effective_from");--> statement-breakpoint
CREATE UNIQUE INDEX "specialty_code_unique" ON "specialty" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "test_instrument_code_unique" ON "test_instrument" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "test_instrument_version_unique" ON "test_instrument_version" USING btree ("instrument_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "verification_checklist_item_version_unique" ON "verification_checklist_item" USING btree ("profession","checklist_version","item_code");--> statement-breakpoint
CREATE INDEX "verification_record_practitioner_decided_idx" ON "verification_record" USING btree ("practitioner_id","decided_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "verification_record_item_unique" ON "verification_record_item" USING btree ("verification_record_id","checklist_item_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_delivery_notification_channel_unique" ON "notification_delivery" USING btree ("notification_id","channel") WHERE "notification_delivery"."notification_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "notification_delivery_invitation_channel_unique" ON "notification_delivery" USING btree ("invitation_id","channel") WHERE "notification_delivery"."invitation_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "notification_delivery_status_due_idx" ON "notification_delivery" USING btree ("status","next_attempt_at");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_preference_user_type_channel_unique" ON "notification_preference" USING btree ("user_id","notification_type","channel");--> statement-breakpoint
CREATE UNIQUE INDEX "idempotency_record_scope_actor_key_unique" ON "idempotency_record" USING btree ("scope","actor_hash","idempotency_key");--> statement-breakpoint
CREATE INDEX "idempotency_record_expires_idx" ON "idempotency_record" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "outbox_event_dedupe_key_unique" ON "outbox_event" USING btree ("dedupe_key");--> statement-breakpoint
CREATE INDEX "outbox_event_status_available_idx" ON "outbox_event" USING btree ("status","available_at");--> statement-breakpoint
CREATE UNIQUE INDEX "reconciliation_item_run_reference_unique" ON "reconciliation_item" USING btree ("run_id","provider_reference") WHERE "reconciliation_item"."provider_reference" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "reconciliation_item_run_idx" ON "reconciliation_item" USING btree ("run_id");--> statement-breakpoint
CREATE UNIQUE INDEX "reconciliation_run_provider_date_number_unique" ON "reconciliation_run" USING btree ("provider","business_date","run_number");--> statement-breakpoint
CREATE UNIQUE INDEX "webhook_event_provider_event_unique" ON "webhook_event" USING btree ("provider","provider_event_id");--> statement-breakpoint
CREATE INDEX "webhook_event_status_received_idx" ON "webhook_event" USING btree ("status","received_at");--> statement-breakpoint
CREATE INDEX "webhook_event_provider_reference_idx" ON "webhook_event" USING btree ("provider","provider_reference");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_provider_reference_unique" ON "payment" USING btree ("provider_reference") WHERE "payment"."provider_reference" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "payment_idempotency_key_unique" ON "payment" USING btree ("idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_schedule_period_unique" ON "payment" USING btree ("schedule_period_id") WHERE "payment"."schedule_period_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "payment_status_created_idx" ON "payment" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "payment_client_created_idx" ON "payment" USING btree ("client_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "payment_allocation_booking_unique" ON "payment_allocation" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "payment_allocation_payment_idx" ON "payment_allocation" USING btree ("payment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_attempt_number_unique" ON "payment_attempt" USING btree ("payment_id","attempt_number");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_attempt_idempotency_unique" ON "payment_attempt" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "payment_attempt_status_time_idx" ON "payment_attempt" USING btree ("status","attempted_at");--> statement-breakpoint
CREATE INDEX "payment_event_payment_time_idx" ON "payment_event" USING btree ("payment_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "refund_provider_reference_unique" ON "refund" USING btree ("provider_reference") WHERE "refund"."provider_reference" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "refund_idempotency_key_unique" ON "refund" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "refund_payment_idx" ON "refund" USING btree ("payment_id");--> statement-breakpoint
CREATE INDEX "refund_event_refund_time_idx" ON "refund_event" USING btree ("refund_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "refund_request_status_requested_idx" ON "refund_request" USING btree ("status","requested_at");--> statement-breakpoint
CREATE INDEX "refund_request_payment_idx" ON "refund_request" USING btree ("payment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "earning_ledger_session_share_booking_unique" ON "earning_ledger_entry" USING btree ("booking_id") WHERE "earning_ledger_entry"."entry_type" = 'session_share' AND "earning_ledger_entry"."booking_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "earning_ledger_practitioner_created_idx" ON "earning_ledger_entry" USING btree ("practitioner_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "earning_stage_value_idx" ON "earning_stage" USING btree ("stage");--> statement-breakpoint
CREATE INDEX "earning_stage_event_entry_time_idx" ON "earning_stage_event" USING btree ("earning_entry_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "payout_transfer_reference_unique" ON "payout" USING btree ("provider_transfer_reference") WHERE "payout"."provider_transfer_reference" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "payout_idempotency_key_unique" ON "payout" USING btree ("idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "payout_one_in_progress_per_practitioner_unique" ON "payout" USING btree ("practitioner_id") WHERE "payout"."status" IN ('requested', 'processing');--> statement-breakpoint
CREATE INDEX "payout_practitioner_requested_idx" ON "payout" USING btree ("practitioner_id","requested_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "payout_allocation_earning_entry_idx" ON "payout_allocation" USING btree ("earning_entry_id");--> statement-breakpoint
CREATE INDEX "payout_event_payout_time_idx" ON "payout_event" USING btree ("payout_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "payout_policy_effective_from_unique" ON "payout_policy" USING btree ("effective_from");--> statement-breakpoint
CREATE INDEX "ai_consent_client_changed_idx" ON "ai_consent" USING btree ("client_id","changed_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "practitioner_embedding_hnsw_idx" ON "practitioner_embedding" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "recommendation_candidate_rank_unique" ON "recommendation_candidate" USING btree ("run_id","rank");--> statement-breakpoint
CREATE INDEX "recommendation_report_status_created_idx" ON "recommendation_report" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "recommendation_run_client_created_idx" ON "recommendation_run" USING btree ("client_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "review_booking_unique" ON "review" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "review_practitioner_submitted_idx" ON "review" USING btree ("practitioner_id","submitted_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "review_moderation_event_review_time_idx" ON "review_moderation_event" USING btree ("review_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "review_report_review_reporter_unique" ON "review_report" USING btree ("review_id","reported_by");--> statement-breakpoint
CREATE INDEX "review_report_status_created_idx" ON "review_report" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_event_provider_event_id_unique" ON "attendance_event" USING btree ("provider_event_id");--> statement-breakpoint
CREATE INDEX "attendance_event_room_occurred_idx" ON "attendance_event" USING btree ("room_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "conversation_participants_unique" ON "conversation" USING btree ("client_id","practitioner_id");--> statement-breakpoint
CREATE INDEX "conversation_booking_booking_idx" ON "conversation_booking" USING btree ("booking_id");--> statement-breakpoint
CREATE UNIQUE INDEX "message_sender_client_message_unique" ON "message" USING btree ("sender_id","client_message_id") WHERE "message"."sender_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "message_conversation_created_idx" ON "message" USING btree ("conversation_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "message_report_status_created_idx" ON "message_report" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "message_report_message_idx" ON "message_report" USING btree ("message_id");--> statement-breakpoint
CREATE UNIQUE INDEX "video_room_booking_unique" ON "video_room" USING btree ("booking_id");--> statement-breakpoint
CREATE UNIQUE INDEX "video_room_provider_room_name_unique" ON "video_room" USING btree ("provider_room_name");--> statement-breakpoint
CREATE INDEX "video_room_status_created_idx" ON "video_room" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "certificate_attempt_unique" ON "certificate" USING btree ("attempt_id");--> statement-breakpoint
CREATE UNIQUE INDEX "certificate_code_unique" ON "certificate" USING btree ("certificate_code");--> statement-breakpoint
CREATE UNIQUE INDEX "certificate_object_key_unique" ON "certificate" USING btree ("object_key");--> statement-breakpoint
CREATE INDEX "practitioner_test_approval_active_idx" ON "practitioner_test_approval" USING btree ("instrument_id","revoked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "test_answer_attempt_question_unique" ON "test_answer" USING btree ("attempt_id","question_code");--> statement-breakpoint
CREATE INDEX "test_answer_attempt_idx" ON "test_answer" USING btree ("attempt_id");--> statement-breakpoint
CREATE UNIQUE INDEX "test_attempt_booking_unique" ON "test_attempt" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "test_attempt_client_created_idx" ON "test_attempt" USING btree ("client_id","created_at" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "account_deletion_request" ADD CONSTRAINT "account_deletion_request_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "notification_id_user_id_unique" ON "notification" USING btree ("id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_email_unique" ON "user" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "notification_user_created_at_idx" ON "notification" USING btree ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "account_deletion_blocker" ADD CONSTRAINT "account_deletion_blocker_resource_type_check" CHECK ("account_deletion_blocker"."resource_type" IN ('booking', 'schedule'));--> statement-breakpoint
ALTER TABLE "account_deletion_request" ADD CONSTRAINT "account_deletion_request_status_check" CHECK ("account_deletion_request"."status" IN ('pending', 'processing', 'blocked', 'completed', 'failed'));--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_role_check" CHECK ("user"."role" IN ('client', 'practitioner', 'admin'));--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_status_check" CHECK ("user"."status" IN ('active', 'deletion_pending', 'suspended'));--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_type_check" CHECK ("notification"."type" IN ('account_update', 'verification_update', 'booking_update', 'booking_reminder', 'payment_update', 'refund_update', 'recurring_payment_failed', 'new_message', 'licence_expiry', 'test_completion', 'review_prompt'));