import { daysUntilHawl, formatAnchor, nextHawlDate, type HijriAnchor } from '@/lib/hijri';
import type { EmailMessage } from '@/server/email';

/** Days before the hawl date on which a reminder is sent. */
export const REMINDER_DAYS = [30, 7, 1] as const;

export interface ReminderCandidate {
  userId: string;
  email: string;
  name: string;
  anchor: HijriAnchor;
}

export interface DueReminder extends ReminderCandidate {
  hawlDate: string;
  daysBefore: number;
}

/** Reminders that fall due today. */
export function dueReminders(candidates: ReminderCandidate[], today: Date): DueReminder[] {
  return candidates.flatMap((c) => {
    const days = daysUntilHawl(c.anchor, today);
    if (!(REMINDER_DAYS as readonly number[]).includes(days)) return [];
    const hawlDate = nextHawlDate(c.anchor, today).toISOString().slice(0, 10);
    return [{ ...c, hawlDate, daysBefore: days }];
  });
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' });

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** The reminder email. It never contains financial values. */
export function reminderEmail(reminder: DueReminder, appUrl: string): EmailMessage {
  const when = reminder.daysBefore === 1 ? 'tomorrow' : `in ${reminder.daysBefore} days`;
  const date = `${formatAnchor(reminder.anchor)} (${dateFormat.format(new Date(reminder.hawlDate))})`;
  const firstName = reminder.name.split(' ')[0] ?? '';
  const intro = `Your Zakat year date, ${date}, is ${when}.`;
  const reviewUrl = `${appUrl}/years`;
  const settingsUrl = `${appUrl}/settings`;
  return {
    to: reminder.email,
    subject: `Your Zakat year date is ${when}`,
    text: `Assalamu alaykum ${firstName},\n\n${intro} You can start your annual review now: ${reviewUrl}\n\nTo stop these reminders, change your settings: ${settingsUrl}\n\nZakath Online`,
    html: `<p>Assalamu alaykum ${escapeHtml(firstName)},</p><p>${escapeHtml(intro)}</p><p><a href="${reviewUrl}">Start your annual review</a></p><p>To stop these reminders, <a href="${settingsUrl}">change your settings</a>.</p><p>Zakath Online</p>`,
  };
}
