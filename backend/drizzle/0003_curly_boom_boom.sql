CREATE TABLE "account_deletion_blocker" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"resource_type" text NOT NULL,
	"resource_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "account_deletion_request" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"firebase_uid" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"locked_until" timestamp with time zone,
	"next_attempt_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "deletion_requested_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "account_deletion_blocker" ADD CONSTRAINT "account_deletion_blocker_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "account_deletion_blocker_resource_unique" ON "account_deletion_blocker" USING btree ("user_id","resource_type","resource_id");--> statement-breakpoint
CREATE INDEX "account_deletion_blocker_user_idx" ON "account_deletion_blocker" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "account_deletion_request_status_idx" ON "account_deletion_request" USING btree ("status","next_attempt_at");