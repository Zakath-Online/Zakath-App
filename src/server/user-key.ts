import 'server-only';
import { eq } from 'drizzle-orm';
import { userKey } from '@/db/schema';
import { createDataKey, importKek, unwrapDataKey } from '@/server/crypto';
import type { Db } from '@/server/db';

/**
 * Returns the user's data key, creating it on first use. Concurrent first calls are safe:
 * only one insert wins, and every caller then unwraps the stored key.
 */
export async function getUserDataKey(db: Db, env: CloudflareEnv, userId: string) {
  const kek = await importKek(env.DATA_ENCRYPTION_KEY);
  let row = await db.query.userKey.findFirst({ where: eq(userKey.userId, userId) });
  if (!row) {
    const { wrappedKey } = await createDataKey(kek, userId);
    await db
      .insert(userKey)
      .values({ userId, wrappedKey, kekVersion: Number(env.DATA_ENCRYPTION_KEY_VERSION) })
      .onConflictDoNothing();
    row = await db.query.userKey.findFirst({ where: eq(userKey.userId, userId) });
    if (!row) throw new Error('Could not create the user data key');
  }
  return unwrapDataKey(kek, row.wrappedKey, userId);
}
