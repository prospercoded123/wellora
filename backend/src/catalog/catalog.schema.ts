/* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access */
import { sql } from 'drizzle-orm';
import {
  boolean,
  bigint,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { user } from '../auth/auth.schema';
import { withCreatedAt, withTimestamps } from '../database/schema-utils';

export const clientProfile = pgTable(
  'client_profile',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    contactPhone: text('contact_phone'),
    timezone: text('timezone').notNull().default('Africa/Lagos'),
    bio: text('bio'),
    photoUrl: text('photo_url'),
    sessionLanguages: text('session_languages')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    ...withTimestamps(),
  },
  (table) => [uniqueIndex('client_profile_user_id_unique').on(table.userId)],
);

export const clientPreference = pgTable(
  'client_preference',
  {
    clientId: uuid('client_id')
      .primaryKey()
      .references(() => clientProfile.id, { onDelete: 'cascade' }),
    needCodes: text('need_codes')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    languageCodes: text('language_codes')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    sessionFormats: text('session_formats')
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    preferredWeekdays: smallint('preferred_weekdays')
      .array()
      .notNull()
      .default(sql`'{}'::smallint[]`),
    budgetMinKobo: bigint('budget_min_kobo', { mode: 'number' }),
    budgetMaxKobo: bigint('budget_max_kobo', { mode: 'number' }),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'client_preference_budget_check',
      sql`(${table.budgetMinKobo} IS NULL OR ${table.budgetMinKobo} >= 0)
        AND (${table.budgetMaxKobo} IS NULL OR ${table.budgetMaxKobo} >= 0)
        AND (${table.budgetMinKobo} IS NULL OR ${table.budgetMaxKobo} IS NULL OR ${table.budgetMinKobo} <= ${table.budgetMaxKobo})`,
    ),
    check(
      'client_preference_weekday_check',
      sql`${table.preferredWeekdays} <@ ARRAY[0, 1, 2, 3, 4, 5, 6]::smallint[]`,
    ),
  ],
);

export const specialty = pgTable(
  'specialty',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    active: boolean('active').notNull().default(true),
    ...withTimestamps(),
  },
  (table) => [uniqueIndex('specialty_code_unique').on(table.code)],
);

export const practitionerProfile = pgTable(
  'practitioner_profile',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    profession: text('profession').notNull(),
    bio: text('bio'),
    status: text('status')
      .$type<
        | 'invited'
        | 'pending'
        | 'approved'
        | 'suspended'
        | 'expired'
        | 'rejected'
      >()
      .notNull()
      .default('invited'),
    licenceNumber: text('licence_number'),
    licenceExpiresOn: date('licence_expires_on'),
    timezone: text('timezone').notNull().default('Africa/Lagos'),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    nextReviewOn: date('next_review_on'),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('practitioner_profile_user_id_unique').on(table.userId),
    check(
      'practitioner_profile_status_check',
      sql`${table.status} IN ('invited', 'pending', 'approved', 'suspended', 'expired', 'rejected')`,
    ),
  ],
);

export const practitionerLanguage = pgTable(
  'practitioner_language',
  {
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'cascade' }),
    languageCode: text('language_code').notNull(),
  },
  (table) => [
    primaryKey({
      name: 'practitioner_language_pk',
      columns: [table.practitionerId, table.languageCode],
    }),
    check(
      'practitioner_language_code_check',
      sql`${table.languageCode} IN ('en', 'pcm', 'yo', 'ig', 'ha')`,
    ),
  ],
);

export const practitionerSpecialty = pgTable(
  'practitioner_specialty',
  {
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'cascade' }),
    specialtyId: uuid('specialty_id')
      .notNull()
      .references(() => specialty.id, { onDelete: 'restrict' }),
  },
  (table) => [
    primaryKey({
      name: 'practitioner_specialty_pk',
      columns: [table.practitionerId, table.specialtyId],
    }),
  ],
);

export const service = pgTable(
  'service',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    serviceType: text('service_type')
      .$type<'psychology' | 'occupational_therapy' | 'online_test'>()
      .notNull(),
    active: boolean('active').notNull().default(true),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('service_code_unique').on(table.code),
    check(
      'service_type_check',
      sql`${table.serviceType} IN ('psychology', 'occupational_therapy', 'online_test')`,
    ),
  ],
);

export const clientPreferenceService = pgTable(
  'client_preference_service',
  {
    clientId: uuid('client_id')
      .notNull()
      .references(() => clientProfile.id, { onDelete: 'cascade' }),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => service.id, { onDelete: 'restrict' }),
  },
  (table) => [
    primaryKey({
      name: 'client_preference_service_pk',
      columns: [table.clientId, table.serviceId],
    }),
  ],
);

export const testInstrument = pgTable(
  'test_instrument',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: text('code').notNull(),
    name: text('name').notNull(),
    activeVersionId: uuid('active_version_id').references(
      () => testInstrumentVersion.id,
      { onDelete: 'restrict' },
    ),
    status: text('status')
      .$type<'draft' | 'active' | 'retired'>()
      .notNull()
      .default('draft'),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('test_instrument_code_unique').on(table.code),
    check(
      'test_instrument_status_check',
      sql`${table.status} IN ('draft', 'active', 'retired')`,
    ),
  ],
);

export const testInstrumentVersion = pgTable(
  'test_instrument_version',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    instrumentId: uuid('instrument_id')
      .notNull()
      .references(() => testInstrument.id, { onDelete: 'restrict' }),
    version: integer('version').notNull(),
    purpose: text('purpose').notNull(),
    preparation: text('preparation'),
    definition: jsonb('definition').notNull(),
    scoringVersion: text('scoring_version').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('test_instrument_version_unique').on(
      table.instrumentId,
      table.version,
    ),
    check('test_instrument_version_positive', sql`${table.version} > 0`),
  ],
);

export const practitionerService = pgTable(
  'practitioner_service',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id as any, {
        onDelete: 'restrict',
      }),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => service.id as any, { onDelete: 'restrict' }),
    testInstrumentVersionId: uuid('test_instrument_version_id').references(
      () => testInstrumentVersion.id,
      { onDelete: 'restrict' },
    ),
    feeKobo: bigint('fee_kobo', { mode: 'number' }).notNull(),
    durationMinutes: smallint('duration_minutes').notNull(),
    active: boolean('active').notNull().default(true),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('practitioner_service_unique').on(
      table.practitionerId,
      table.serviceId,
    ),
    check('practitioner_service_fee_check', sql`${table.feeKobo} > 0`),
    check(
      'practitioner_service_duration_check',
      sql`${table.durationMinutes} > 0`,
    ),
  ],
);

export const servicePricingPolicy = pgTable(
  'service_pricing_policy',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => service.id, { onDelete: 'restrict' }),
    minimumFeeKobo: bigint('minimum_fee_kobo', { mode: 'number' }).notNull(),
    maximumFeeKobo: bigint('maximum_fee_kobo', { mode: 'number' }).notNull(),
    commissionRateBps: smallint('commission_rate_bps').notNull(),
    effectiveFrom: timestamp('effective_from', {
      withTimezone: true,
    }).notNull(),
    effectiveUntil: timestamp('effective_until', { withTimezone: true }),
    updatedBy: uuid('updated_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('service_pricing_policy_effective_unique').on(
      table.serviceId,
      table.effectiveFrom,
    ),
    check(
      'service_pricing_policy_fee_range_check',
      sql`${table.minimumFeeKobo} > 0 AND ${table.maximumFeeKobo} >= ${table.minimumFeeKobo}`,
    ),
    check(
      'service_pricing_policy_commission_check',
      sql`${table.commissionRateBps} BETWEEN 0 AND 10000`,
    ),
    check(
      'service_pricing_policy_effective_range_check',
      sql`${table.effectiveUntil} IS NULL OR ${table.effectiveUntil} > ${table.effectiveFrom}`,
    ),
  ],
);

export const practitionerInvitation = pgTable(
  'practitioner_invitation',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull(),
    profession: text('profession').notNull(),
    tokenHash: text('token_hash').notNull(),
    invitedBy: uuid('invited_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('practitioner_invitation_token_hash_unique').on(
      table.tokenHash,
    ),
    index('practitioner_invitation_email_idx').on(table.email),
  ],
);

export const evidenceDocument = pgTable(
  'evidence_document',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    documentType: text('document_type').notNull(),
    objectKey: text('object_key').notNull(),
    contentType: text('content_type').notNull(),
    sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
    sha256: text('sha256').notNull(),
    uploadedAt: timestamp('uploaded_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('evidence_document_object_key_unique').on(table.objectKey),
    check(
      'evidence_document_size_check',
      sql`${table.sizeBytes} BETWEEN 1 AND 10485760`,
    ),
  ],
);

export const verificationChecklistItem = pgTable(
  'verification_checklist_item',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profession: text('profession').notNull(),
    checklistVersion: text('checklist_version').notNull(),
    itemCode: text('item_code').notNull(),
    label: text('label').notNull(),
    required: boolean('required').notNull(),
    active: boolean('active').notNull().default(true),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('verification_checklist_item_version_unique').on(
      table.profession,
      table.checklistVersion,
      table.itemCode,
    ),
  ],
);

export const verificationRecord = pgTable(
  'verification_record',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    reviewerId: uuid('reviewer_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    checklistVersion: text('checklist_version').notNull(),
    decision: text('decision')
      .$type<
        | 'approved'
        | 'more_evidence_requested'
        | 'rejected'
        | 'suspended'
        | 'reactivated'
      >()
      .notNull(),
    reason: text('reason').notNull(),
    licenceExpiresOn: date('licence_expires_on'),
    nextReviewOn: date('next_review_on'),
    decidedAt: timestamp('decided_at', { withTimezone: true }).notNull(),
    ...withCreatedAt(),
  },
  (table) => [
    check(
      'verification_record_decision_check',
      sql`${table.decision} IN ('approved', 'more_evidence_requested', 'rejected', 'suspended', 'reactivated')`,
    ),
    index('verification_record_practitioner_decided_idx').on(
      table.practitionerId,
      table.decidedAt.desc(),
    ),
  ],
);

export const verificationRecordItem = pgTable(
  'verification_record_item',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    verificationRecordId: uuid('verification_record_id')
      .notNull()
      .references(() => verificationRecord.id, { onDelete: 'cascade' }),
    checklistItemId: uuid('checklist_item_id')
      .notNull()
      .references(() => verificationChecklistItem.id, {
        onDelete: 'restrict',
      }),
    evidenceDocumentId: uuid('evidence_document_id').references(
      () => evidenceDocument.id,
      { onDelete: 'set null' },
    ),
    result: text('result')
      .$type<'verified' | 'missing' | 'rejected' | 'not_applicable'>()
      .notNull(),
    reviewNote: text('review_note'),
    ...withCreatedAt(),
  },
  (table) => [
    uniqueIndex('verification_record_item_unique').on(
      table.verificationRecordId,
      table.checklistItemId,
    ),
    check(
      'verification_record_item_result_check',
      sql`${table.result} IN ('verified', 'missing', 'rejected', 'not_applicable')`,
    ),
  ],
);

export const practitionerPayoutAccount = pgTable(
  'practitioner_payout_account',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'restrict' }),
    bankCode: text('bank_code').notNull(),
    accountNumberCiphertext: text('account_number_ciphertext').notNull(),
    encryptionKeyVersion: text('encryption_key_version').notNull(),
    accountName: text('account_name').notNull(),
    paystackRecipientCode: text('paystack_recipient_code').notNull(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }).notNull(),
    payoutHoldUntil: timestamp('payout_hold_until', { withTimezone: true }),
    updatedBy: uuid('updated_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    ...withTimestamps(),
  },
  (table) => [
    uniqueIndex('practitioner_payout_account_practitioner_unique').on(
      table.practitionerId,
    ),
    uniqueIndex('practitioner_payout_account_recipient_unique').on(
      table.paystackRecipientCode,
    ),
  ],
);

export const availabilityRule = pgTable(
  'availability_rule',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'cascade' }),
    weekday: smallint('weekday').notNull(),
    startLocal: time('start_local').notNull(),
    endLocal: time('end_local').notNull(),
    timezone: text('timezone').notNull(),
    effectiveFrom: date('effective_from').notNull(),
    effectiveUntil: date('effective_until'),
    active: boolean('active').notNull().default(true),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'availability_rule_weekday_check',
      sql`${table.weekday} BETWEEN 0 AND 6`,
    ),
    check(
      'availability_rule_time_check',
      sql`${table.endLocal} > ${table.startLocal}`,
    ),
    check(
      'availability_rule_effective_range_check',
      sql`${table.effectiveUntil} IS NULL OR ${table.effectiveUntil} >= ${table.effectiveFrom}`,
    ),
    index('availability_rule_practitioner_weekday_idx').on(
      table.practitionerId,
      table.weekday,
      table.active,
    ),
  ],
);

export const availabilityException = pgTable(
  'availability_exception',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    practitionerId: uuid('practitioner_id')
      .notNull()
      .references(() => practitionerProfile.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<'block' | 'override'>().notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    reason: text('reason'),
    createdBy: uuid('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    ...withTimestamps(),
  },
  (table) => [
    check(
      'availability_exception_kind_check',
      sql`${table.kind} IN ('block', 'override')`,
    ),
    check(
      'availability_exception_time_check',
      sql`${table.endsAt} > ${table.startsAt}`,
    ),
    index('availability_exception_practitioner_time_idx').on(
      table.practitionerId,
      table.startsAt,
      table.endsAt,
    ),
  ],
);

export const catalogSchema = {
  clientProfile,
  clientPreference,
  clientPreferenceService,
  specialty,
  practitionerProfile,
  practitionerLanguage,
  practitionerSpecialty,
  service,
  practitionerService,
  servicePricingPolicy,
  practitionerInvitation,
  evidenceDocument,
  verificationChecklistItem,
  verificationRecord,
  verificationRecordItem,
  practitionerPayoutAccount,
  availabilityRule,
  availabilityException,
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  testInstrument: testInstrument,
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  testInstrumentVersion: testInstrumentVersion,
} as const;
