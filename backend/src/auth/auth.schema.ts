import {
  boolean,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export type AuthTokenType = 'email_verification' | 'password_reset';

export const user = pgTable(
  'user',
  {
    id: text('id').primaryKey(),
    firebaseUid: text('firebase_uid'),
    name: text('name').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash'),
    emailVerified: boolean('email_verified').notNull().default(false),
    role: text('role').notNull().default('client'),
    preferredLanguage: text('preferred_language').notNull().default('English'),
    ageConfirmed: boolean('age_confirmed').notNull().default(false),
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
    uniqueIndex('user_email_unique').on(table.email),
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
    userId: text('user_id')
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
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [
    uniqueIndex('auth_token_hash_unique').on(table.tokenHash),
    index('auth_token_user_type_idx').on(table.userId, table.tokenType),
    index('auth_token_expires_at_idx').on(table.expiresAt),
  ],
);

export const authSchema = {
  user,
  session,
  authToken,
};
