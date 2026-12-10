import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const timestamps = {
  createdAt: integer('created_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
    .notNull()
    .default(sql`(unixepoch() * 1000)`)
    .$onUpdate(() => new Date()),
};

// ── Better Auth tables. Keys and field names must match Better Auth's model names. ──

export const user = sqliteTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
  image: text('image'),
  twoFactorEnabled: integer('two_factor_enabled', { mode: 'boolean' }).default(false),
  ...timestamps,
});

export const session = sqliteTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    token: text('token').notNull().unique(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (t) => [index('session_user_id_idx').on(t.userId)],
);

export const account = sqliteTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp_ms' }),
    refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp_ms' }),
    scope: text('scope'),
    password: text('password'),
    ...timestamps,
  },
  (t) => [index('account_user_id_idx').on(t.userId)],
);

export const verification = sqliteTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
    ...timestamps,
  },
  (t) => [index('verification_identifier_idx').on(t.identifier)],
);

export const rateLimit = sqliteTable('rate_limit', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  count: integer('count').notNull(),
  lastRequest: integer('last_request').notNull(),
});

/** TOTP secrets and backup codes, encrypted by Better Auth with BETTER_AUTH_SECRET. */
export const twoFactor = sqliteTable(
  'two_factor',
  {
    id: text('id').primaryKey(),
    secret: text('secret').notNull(),
    backupCodes: text('backup_codes').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    verified: integer('verified', { mode: 'boolean' }).default(true),
    failedVerificationCount: integer('failed_verification_count').default(0),
    lockedUntil: integer('locked_until', { mode: 'timestamp_ms' }),
  },
  (t) => [index('two_factor_user_id_idx').on(t.userId)],
);

/** WebAuthn passkeys: public keys only. */
export const passkey = sqliteTable(
  'passkey',
  {
    id: text('id').primaryKey(),
    name: text('name'),
    publicKey: text('public_key').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    credentialID: text('credential_id').notNull(),
    counter: integer('counter').notNull(),
    deviceType: text('device_type').notNull(),
    backedUp: integer('backed_up', { mode: 'boolean' }).notNull(),
    transports: text('transports'),
    createdAt: integer('created_at', { mode: 'timestamp_ms' }),
    aaguid: text('aaguid'),
  },
  (t) => [
    index('passkey_user_id_idx').on(t.userId),
    index('passkey_credential_id_idx').on(t.credentialID),
  ],
);

// ── App tables ──

/** Settings that carry over from one Zakat year to the next. No financial values. */
export const profile = sqliteTable('profile', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  /** ISO 3166-1 alpha-2. */
  country: text('country').notNull(),
  /** ISO 4217. */
  baseCurrency: text('base_currency').notNull(),
  /** Hawl date as a Hijri (Umm al-Qura) month (1–12) and day (1–30). */
  hawlMonth: integer('hawl_month').notNull(),
  hawlDay: integer('hawl_day').notNull(),
  remindersEnabled: integer('reminders_enabled', { mode: 'boolean' }).notNull().default(true),
  ...timestamps,
});

/**
 * Each user's data key, wrapped with the key-encryption key (ADR 0008).
 * Deleting this row makes the user's encrypted payloads unreadable, including in backups.
 */
export const userKey = sqliteTable('user_key', {
  userId: text('user_id')
    .primaryKey()
    .references(() => user.id, { onDelete: 'cascade' }),
  wrappedKey: text('wrapped_key').notNull(),
  kekVersion: integer('kek_version').notNull(),
  ...timestamps,
});

/** Security-relevant events. Never holds financial values. */
export const auditEvent = sqliteTable(
  'audit_event',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    at: integer('at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => [index('audit_event_user_id_idx').on(t.userId)],
);

/**
 * Something the user owns. It persists across Zakat years and is archived, never deleted,
 * when they no longer have it. Label, amount and weight live only in the encrypted payload.
 */
export const holding = sqliteTable(
  'holding',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** An engine AssetCategory. */
    category: text('category').notNull(),
    /** `value`: an amount in `currency`. `weight`: grams of gold or silver. */
    kind: text('kind', { enum: ['value', 'weight'] }).notNull(),
    currency: text('currency').notNull(),
    payload: text('payload').notNull(),
    archivedAt: integer('archived_at', { mode: 'timestamp_ms' }),
    ...timestamps,
  },
  (t) => [index('holding_user_id_idx').on(t.userId)],
);

/** Something the user owes. Deductibility is decided by the methodology, never here. */
export const liability = sqliteTable(
  'liability',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** An engine LiabilityCategory. */
    category: text('category').notNull(),
    currency: text('currency').notNull(),
    payload: text('payload').notNull(),
    archivedAt: integer('archived_at', { mode: 'timestamp_ms' }),
    ...timestamps,
  },
  (t) => [index('liability_user_id_idx').on(t.userId)],
);

/**
 * One hawl cycle. Opened for review on or near the hawl date, then calculated and paid.
 * Calculation results and prices are encrypted.
 */
export const zakatYear = sqliteTable(
  'zakat_year',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    /** Gregorian date of the hawl, YYYY-MM-DD. */
    hawlDate: text('hawl_date').notNull(),
    hijriYear: integer('hijri_year').notNull(),
    baseCurrency: text('base_currency').notNull(),
    status: text('status', { enum: ['open', 'reviewed', 'calculated'] })
      .notNull()
      .default('open'),
    reviewedAt: integer('reviewed_at', { mode: 'timestamp_ms' }),
    /** Encrypted engine result, prices and methodology; set when a calculation is saved. */
    calculation: text('calculation'),
    calculatedAt: integer('calculated_at', { mode: 'timestamp_ms' }),
    ...timestamps,
  },
  (t) => [uniqueIndex('zakat_year_user_hijri_year_idx').on(t.userId, t.hijriYear)],
);

/** A record's values frozen at a year's review, for history and year-over-year comparison. */
export const snapshotItem = sqliteTable(
  'snapshot_item',
  {
    id: text('id').primaryKey(),
    zakatYearId: text('zakat_year_id')
      .notNull()
      .references(() => zakatYear.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    recordType: text('record_type', { enum: ['holding', 'liability'] }).notNull(),
    /** The holding or liability this came from. Kept even after the record is archived. */
    recordId: text('record_id').notNull(),
    change: text('change', { enum: ['unchanged', 'updated', 'added', 'removed'] }).notNull(),
    payload: text('payload').notNull(),
  },
  (t) => [index('snapshot_item_year_idx').on(t.zakatYearId)],
);

/** A Zakat payment towards a year. */
export const payment = sqliteTable(
  'payment',
  {
    id: text('id').primaryKey(),
    zakatYearId: text('zakat_year_id')
      .notNull()
      .references(() => zakatYear.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    paidOn: text('paid_on').notNull(),
    currency: text('currency').notNull(),
    /** Encrypted amount and optional note. */
    payload: text('payload').notNull(),
    ...timestamps,
  },
  (t) => [index('payment_year_idx').on(t.zakatYearId)],
);

/** Reminder emails already sent, so each is sent once per hawl date and lead time. */
export const reminderSent = sqliteTable(
  'reminder_sent',
  {
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    hawlDate: text('hawl_date').notNull(),
    daysBefore: integer('days_before').notNull(),
    sentAt: integer('sent_at', { mode: 'timestamp_ms' })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (t) => [uniqueIndex('reminder_sent_unique_idx').on(t.userId, t.hawlDate, t.daysBefore)],
);
