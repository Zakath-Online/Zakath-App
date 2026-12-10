import { firebaseConfig } from '@/firebase/config';
import { createFirestore, FirestoreError } from '@/firebase/firestore';
import { createIdentity } from '@/firebase/identity';
import {
  dueReminders,
  reminderEmail,
  type ReminderCandidate,
} from '@/features/reminders/reminders';
import { createEmailSender, type SendEmail } from '@/server/email';

interface StoredProfile {
  hawlMonth: number;
  hawlDay: number;
  remindersEnabled: boolean;
}

/**
 * Sends today's hawl reminders. Runs from the daily cron trigger. Each reminder is claimed
 * in `remindersSent` before sending, so overlapping runs never send it twice; a failed send
 * releases the claim. Logs counts only, never addresses or financial data.
 */
export async function sendReminders(
  env: CloudflareEnv,
  now: Date,
  send: SendEmail = createEmailSender(env),
) {
  const config = firebaseConfig(env);
  const firestore = createFirestore(config);
  const identity = createIdentity(config);

  const profiles = await firestore.query<StoredProfile>('', 'users', {
    where: [['remindersEnabled', '==', true]],
  });
  const candidates: ReminderCandidate[] = [];
  for (const { id, data } of profiles) {
    const account = await identity.getAccount(id);
    if (!account?.emailVerified || account.disabled) continue;
    candidates.push({
      userId: id,
      email: account.email,
      name: account.displayName || account.email,
      anchor: { month: data.hawlMonth, day: data.hawlDay },
    });
  }
  const due = dueReminders(candidates, now);

  let sent = 0;
  let failed = 0;
  for (const reminder of due) {
    const claim = `remindersSent/${reminder.userId}_${reminder.hawlDate}_${reminder.daysBefore}`;
    try {
      await firestore.commit([
        firestore.create(claim, { uid: reminder.userId, sentAt: new Date() }),
      ]);
    } catch (e) {
      if (e instanceof FirestoreError && e.status === 409) continue;
      throw e;
    }
    try {
      await send(reminderEmail(reminder, env.APP_URL));
      sent++;
    } catch {
      failed++;
      await firestore.commit([firestore.remove(claim)]);
    }
  }
  console.info(`[reminders] due=${due.length} sent=${sent} failed=${failed}`);
  return { due: due.length, sent, failed };
}
