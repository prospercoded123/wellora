-- Migration for adding columns to booking, client_profile, payment_event tables
ALTER TABLE "booking" ADD COLUMN "cancel_reason_text" text;--> statement-breakpoint
ALTER TABLE "client_profile" ADD COLUMN "bio" text;--> statement-breakpoint
ALTER TABLE "client_profile" ADD COLUMN "photo_url" text;--> statement-breakpoint
ALTER TABLE "client_profile" ADD COLUMN "session_languages" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_event" ADD COLUMN "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint

-- Migration for platform fee settings (M2-T6.2)
-- Platform fee setting: audit trail of fee changes
CREATE TABLE "platform_fee_setting" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "effective_percentage" smallint NOT NULL,
  "status" text DEFAULT 'active' NOT NULL,
  "effective_from" timestamp(3) DEFAULT now() NOT NULL,
  "effective_until" timestamp(3),
  "reason_code" text,
  "updated_by" uuid NOT NULL REFERENCES "user"("id") ON DELETE RESTRICT,
  "created_at" timestamp(3) DEFAULT now() NOT NULL,
  "updated_at" timestamp(3) DEFAULT now() NOT NULL
);--> statement-breakpoint

-- Platform fee config: singleton table for current active fee
CREATE TABLE "platform_fee_config" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "fee_percentage" smallint NOT NULL,
  "last_updated_at" timestamp(3) DEFAULT now() NOT NULL,
  "last_updated_by" uuid NOT NULL REFERENCES "user"("id") ON DELETE RESTRICT
);