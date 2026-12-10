import 'server-only';
import { FirestoreError, type Firestore } from '@/firebase/firestore';
import { createDataKey, importKek, unwrapDataKey } from '@/server/crypto';

interface StoredKey {
  wrappedKey: string;
  kekVersion: number;
}

/** Wrapped data keys live apart from user data so deletion can shred them first (ADR 0009). */
export const keyPath = (userId: string) => `keys/${userId}`;

/**
 * Returns the user's data key, creating it on first use. Concurrent first calls are safe:
 * only one create wins, and every caller then unwraps the stored key.
 */
export async function getUserDataKey(firestore: Firestore, env: CloudflareEnv, userId: string) {
  const kek = await importKek(env.DATA_ENCRYPTION_KEY);
  let stored = await firestore.get<StoredKey>(keyPath(userId));
  if (!stored) {
    const { wrappedKey } = await createDataKey(kek, userId);
    try {
      await firestore.commit([
        firestore.create(keyPath(userId), {
          wrappedKey,
          kekVersion: Number(env.DATA_ENCRYPTION_KEY_VERSION),
          createdAt: new Date(),
        }),
      ]);
    } catch (e) {
      if (!(e instanceof FirestoreError && e.status === 409)) throw e;
    }
    stored = await firestore.get<StoredKey>(keyPath(userId));
    if (!stored) throw new Error('Could not create the user data key');
  }
  return unwrapDataKey(kek, stored.data.wrappedKey, userId);
}
