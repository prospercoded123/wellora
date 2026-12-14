-- Migration for video rooms, attendance events, and session outcomes
-- Video rooms for Daily.co integration
CREATE TABLE "video_room" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "booking_id" uuid NOT NULL REFERENCES "booking"("id") ON DELETE RESTRICT,
  "provider" text DEFAULT 'daily' NOT NULL,
  "provider_room_name" text NOT NULL,
  "status" text DEFAULT 'pending' NOT NULL,
  "expires_at" timestamp(3),
  "failure_code" text,
  "created_at" timestamp(3) DEFAULT now() NOT NULL,
  "updated_at" timestamp(3) DEFAULT now() NOT NULL
);

-- Attendance events for tracking session participation
CREATE TABLE "attendance_event" (
  "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  "room_id" uuid NOT NULL REFERENCES "video_room"("id") ON DELETE RESTRICT,
  "provider_event_id" text NOT NULL,
  "participant_role" text NOT NULL,
  "event_type" text NOT NULL,
  "occurred_at" timestamp(3) NOT NULL,
  "created_at" timestamp(3) DEFAULT now() NOT NULL
);

-- Session outcomes for recording results
CREATE TABLE "session_outcome" (
  "booking_id" uuid PRIMARY KEY REFERENCES "booking"("id") ON DELETE RESTRICT,
  "outcome" text NOT NULL,
  "decided_by" text NOT NULL,
  "reviewed_by" uuid REFERENCES "user"("id") ON DELETE SET NULL,
  "reason_code" text,
  "practitioner_notes" text,
  "decided_at" timestamp(3) DEFAULT now() NOT NULL,
  "resolved_at" timestamp(3),
  "created_at" timestamp(3) DEFAULT now() NOT NULL,
  "updated_at" timestamp(3) DEFAULT now() NOT NULL
);

-- Indices for video_room
CREATE UNIQUE INDEX "video_room_booking_unique" ON "video_room"("booking_id");
CREATE UNIQUE INDEX "video_room_provider_room_name_unique" ON "video_room"("provider_room_name");
CREATE CHECK ("video_room_provider_check" CHECK ("provider" = 'daily'));
CREATE CHECK ("video_room_status_check" CHECK ("status" IN ('pending', 'ready', 'failed', 'expired')));
CREATE INDEX "video_room_status_created_idx" ON "video_room"("status", "created_at");

-- Indices for attendance_event
CREATE UNIQUE INDEX "attendance_event_provider_event_id_unique" ON "attendance_event"("provider_event_id");
CREATE CHECK ("attendance_event_role_check" CHECK ("participant_role" IN ('client', 'practitioner')));
CREATE CHECK ("attendance_event_type_check" CHECK ("event_type" IN ('joined', 'left')));
CREATE INDEX "attendance_event_room_occurred_idx" ON "attendance_event"("room_id", "occurred_at");

-- Indices for session_outcome
CREATE CHECK ("session_outcome_value_check" CHECK ("outcome" IN ('completed', 'client_no_show', 'practitioner_no_show', 'technical_failure', 'needs_review')));
CREATE CHECK ("session_outcome_decider_check" CHECK ("decided_by" IN ('system', 'admin')));