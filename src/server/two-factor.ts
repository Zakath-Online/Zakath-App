import 'server-only';
import {
  generateBackupCodes,
  generateSecret,
  hashBackupCode,
  otpauthUri,
  verifyTotp,
} from '@/lib/totp';
import { decryptJson, encryptJson } from '@/server/crypto';
import { getFirebase } from '@/server/firebase';
import { getUserDataKey } from '@/server/user-key';

// Two-step sign-in, kept by Hawl itself because Firebase's needs a paid plan (ADR 0010).
// The TOTP secret is encrypted with the user's data key; backup codes are stored hashed.

interface StoredTwoFactor {
  secret: string;
  backupCodes: string[];
  enabled: boolean;
  failures?: number;
  lockedUntil?: Date | null;
}

/** After this many wrong codes in a row, codes are refused for LOCK_MINUTES. */
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

const path = (userId: string) => `twoFactor/${userId}`;
const secretContext = (userId: string) => `totp:${userId}`;

async function load(userId: string) {
  const { env, firestore } = await getFirebase();
  const doc = await firestore.get<StoredTwoFactor>(path(userId));
  return { env, firestore, stored: doc?.data };
}

async function secretOf(userId: string, stored: StoredTwoFactor) {
  const { env, firestore } = await getFirebase();
  const key = await getUserDataKey(firestore, env, userId);
  return decryptJson<string>(key, stored.secret, secretContext(userId));
}

export async function isTwoFactorEnabled(userId: string): Promise<boolean> {
  return (await load(userId)).stored?.enabled ?? false;
}

/** Starts setup: stores a new, not yet enabled secret and returns what the user must save. */
export async function beginTwoFactorSetup(userId: string, email: string) {
  const { env, firestore } = await getFirebase();
  const key = await getUserDataKey(firestore, env, userId);
  const secret = generateSecret();
  const backupCodes = generateBackupCodes();
  await firestore.commit([
    firestore.set(path(userId), {
      secret: await encryptJson(key, secret, secretContext(userId)),
      backupCodes: await Promise.all(backupCodes.map(hashBackupCode)),
      enabled: false,
      updatedAt: new Date(),
    }),
  ]);
  return { secret, uri: otpauthUri(secret, email), backupCodes };
}

/** Turns two-step sign-in on once the user proves their app produces the right code. */
export async function confirmTwoFactorSetup(userId: string, code: string): Promise<boolean> {
  const { firestore, stored } = await load(userId);
  if (!stored || stored.enabled) return false;
  if (!(await verifyTotp(await secretOf(userId, stored), code))) return false;
  await firestore.commit([
    firestore.update(path(userId), { enabled: true, updatedAt: new Date() }),
    firestore.create(`users/${userId}/audit/${crypto.randomUUID()}`, {
      type: 'two-factor.enabled',
      createdAt: new Date(),
    }),
  ]);
  return true;
}

/**
 * Checks a sign-in code: an authenticator code, or a backup code, which is then used up.
 */
export async function verifyTwoFactorCode(userId: string, code: string): Promise<boolean> {
  const { firestore, stored } = await load(userId);
  if (!stored?.enabled) return false;
  if (stored.lockedUntil && stored.lockedUntil > new Date()) return false;

  const reset = { failures: 0, lockedUntil: null, updatedAt: new Date() };
  if (await verifyTotp(await secretOf(userId, stored), code)) {
    if (stored.failures) await firestore.commit([firestore.update(path(userId), reset)]);
    return true;
  }
  const hashed = await hashBackupCode(code);
  if (stored.backupCodes.includes(hashed)) {
    await firestore.commit([
      firestore.update(path(userId), {
        ...reset,
        backupCodes: stored.backupCodes.filter((c) => c !== hashed),
      }),
    ]);
    return true;
  }
  const failures = (stored.failures ?? 0) + 1;
  await firestore.commit([
    firestore.update(
      path(userId),
      failures >= MAX_FAILURES
        ? { failures: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
        : { failures },
    ),
  ]);
  return false;
}

export async function disableTwoFactor(userId: string, code: string): Promise<boolean> {
  if (!(await verifyTwoFactorCode(userId, code))) return false;
  const { firestore } = await getFirebase();
  await firestore.commit([
    firestore.remove(path(userId)),
    firestore.create(`users/${userId}/audit/${crypto.randomUUID()}`, {
      type: 'two-factor.disabled',
      createdAt: new Date(),
    }),
  ]);
  return true;
}
