import { and, eq } from 'drizzle-orm';
import { createDb } from '@/db/client';
import { profile, reminderSent, user } from '@/db/schema';
import { dueReminders, reminderEmail } from '@/features/reminders/reminders';
import { createEmailSender, type SendEmail } from '@/server/email';

/**
 * Sends today's hawl reminders. Runs from the daily cron trigger. Each reminder is claimed
 * in `reminder_sent` before sending, so overlapping runs never send it twice; a failed send
 * releases the claim. Logs counts only, never addresses or financial data.
 */
export async function sendReminders(
  env: CloudflareEnv,
  now: Date,
  send: SendEmail = createEmailSender(env),
) {
  const db = createDb(env.DB);
  const rows = await db
    .select({
      userId: user.id,
      email: user.email,
      name: user.name,
      month: profile.hawlMonth,
      day: profile.hawlDay,
    })
    .from(profile)
    .innerJoin(user, eq(user.id, profile.userId))
    .where(and(eq(profile.remindersEnabled, true), eq(user.emailVerified, true)));

  const due = dueReminders(
    rows.map((r) => ({
      userId: r.userId,
      email: r.email,
      name: r.name,
      anchor: { month: r.month, day: r.day },
    })),
    now,
  );

  let sent = 0;
  let failed = 0;
  for (const reminder of due) {
    const key = {
      userId: reminder.userId,
      hawlDate: reminder.hawlDate,
      daysBefore: reminder.daysBefore,
    };
    const claimed = await db.insert(reminderSent).values(key).onConflictDoNothing().returning();
    if (claimed.length === 0) continue;
    try {
      await send(reminderEmail(reminder, env.BETTER_AUTH_URL));
      sent++;
    } catch {
      failed++;
      await db
        .delete(reminderSent)
        .where(
          and(
            eq(reminderSent.userId, key.userId),
            eq(reminderSent.hawlDate, key.hawlDate),
            eq(reminderSent.daysBefore, key.daysBefore),
          ),
        );
    }
  }
  console.info(`[reminders] due=${due.length} sent=${sent} failed=${failed}`);
  return { due: due.length, sent, failed };
}
