import 'server-only';
import type { Firestore, Write } from '@/firebase/firestore';

/** An audit entry for the user's own history. Event types only, never values. */
export function auditWrite(firestore: Firestore, userId: string, type: string): Write {
  return firestore.create(`users/${userId}/audit/${crypto.randomUUID()}`, {
    type,
    createdAt: new Date(),
  });
}
