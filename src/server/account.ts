import 'server-only';
import { getFirebase } from '@/server/firebase';
import { keyPath } from '@/server/user-key';

/**
 * Deletes everything about a user (ADR 0009). The wrapped data key goes first, so any copy
 * of their encrypted records that survives elsewhere can no longer be decrypted.
 */
export async function deleteAccountData(userId: string) {
  const { firestore, identity } = await getFirebase();
  await firestore.commit([firestore.remove(keyPath(userId))]);
  await firestore.removeTree(`users/${userId}`);
  const reminders = await firestore.query('', 'remindersSent', { where: [['uid', '==', userId]] });
  const tickets = await firestore.query('', 'tickets', { where: [['uid', '==', userId]] });
  for (const ticket of tickets) await firestore.removeTree(ticket.path);
  await firestore.commit([
    firestore.remove(`twoFactor/${userId}`),
    ...reminders.map((r) => firestore.remove(r.path)),
  ]);
  await identity.deleteAccount(userId);
}
