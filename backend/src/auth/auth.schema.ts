import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export type AccountStatus = 'active' | 'deletion_pending' | 'suspended';
export type AuthTokenType = 'email_verification' | 'password_reset';

export const user = pgTable(
  'user',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    firebaseUid: text('firebase_uid'),
    name: text('name').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash'),
    emailVerified: boolean('email_verified').notNull().default(false),
    role: text('role').notNull().default('client'),
    status: text('status').$type<AccountStatus>().notNull().default('active'),
    preferredLanguage: text('preferred_language').notNull().default('English'),
    ageConfirmed: boolean('age_confirmed').notNull().default(false),
    deletionRequestedAt: timestamp('deletion_requested_at', {
      withTimezone: true,
    }),
    termsAcceptedAt: timestamp('terms_accepted_at', {
      withTimezone: true,
    }).notNull(),
    termsVersion: text('terms_version').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'user_role_check',
      sql`${table.role} IN ('client', 'practitioner', 'admin')`,
    ),
    check(
      'user_status_check',
      sql`${table.status} IN ('active', 'deletion_pending', 'suspended')`,
    ),
    uniqueIndex('user_email_unique').on(sql`lower(${table.email})`),
    uniqueIndex('user_firebase_uid_unique').on(table.firebaseUid),
  ],
);

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [
    uniqueIndex('session_token_hash_unique').on(table.tokenHash),
    index('session_user_id_idx').on(table.userId),
    index('session_expires_at_idx').on(table.expiresAt),
  ],
);

export const authToken = pgTable(
  'auth_token',
  {
    id: text('id').primaryKey(),
    tokenHash: text('token_hash').notNull(),
    tokenType: text('token_type').$type<AuthTokenType>().notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [
    uniqueIndex('auth_token_hash_unique').on(table.tokenHash),
    index('auth_token_user_type_idx').on(table.userId, table.tokenType),
    index('auth_token_expires_at_idx').on(table.expiresAt),
  ],
);

export type AccountDeletionStatus =
  'pending' | 'processing' | 'blocked' | 'completed' | 'failed';

export const accountDeletionRequest = pgTable(
  'account_deletion_request',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => user.id, { onDelete: 'set null' }),
    firebaseUid: text('firebase_uid'),
    status: text('status')
      .$type<AccountDeletionStatus>()
      .notNull()
      .default('pending'),
    attempts: integer('attempts').notNull().default(0),
    failureCode: text('failure_code'),
    requestedAt: timestamp('requested_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
  },
  (table) => [
    check(
      'account_deletion_request_status_check',
      sql`${table.status} IN ('pending', 'processing', 'blocked', 'completed', 'failed')`,
    ),
    index('account_deletion_request_status_idx').on(
      table.status,
      table.nextAttemptAt,
    ),
  ],
);

export type AccountDeletionBlockerType = 'booking' | 'schedule';

export const accountDeletionBlocker = pgTable(
  'account_deletion_blocker',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    resourceType: text('resource_type')
      .$type<AccountDeletionBlockerType>()
      .notNull(),
    resourceId: uuid('resource_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      'account_deletion_blocker_resource_type_check',
      sql`${table.resourceType} IN ('booking', 'schedule')`,
    ),
    uniqueIndex('account_deletion_blocker_resource_unique').on(
      table.userId,
      table.resourceType,
      table.resourceId,
    ),
    index('account_deletion_blocker_user_idx').on(table.userId),
  ],
);

export const authSchema = {
  user,
  session,
  authToken,
  accountDeletionRequest,
  accountDeletionBlocker,
};
