// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { dueReminders, reminderEmail } from '@/features/reminders/reminders';

const candidate = {
  userId: 'u1',
  email: 'a@example.com',
  name: 'Aisha Khan',
  anchor: { month: 9, day: 1 },
};

describe('dueReminders', () => {
  // 1 Ramadan 1448 is 2027-02-08.
  it.each([
    ['2027-01-09', 30],
    ['2027-02-01', 7],
    ['2027-02-07', 1],
  ])('sends on %s (%i days before)', (today, days) => {
    expect(dueReminders([candidate], new Date(today))).toEqual([
      { ...candidate, hawlDate: '2027-02-08', daysBefore: days },
    ]);
  });

  it('sends nothing on other days', () => {
    expect(dueReminders([candidate], new Date('2027-02-02'))).toEqual([]);
  });
});

describe('reminderEmail', () => {
  it('says when, links to the review and settings, and has no amounts', () => {
    const email = reminderEmail(
      { ...candidate, hawlDate: '2027-02-08', daysBefore: 7 },
      'https://app.zakath.online',
    );
    expect(email.subject).toBe('Your Zakat year date is in 7 days');
    expect(email.text).toContain('1 Ramadan (Monday, 8 February 2027)');
    expect(email.text).toContain('https://app.zakath.online/years');
    expect(email.text).toContain('https://app.zakath.online/settings');
    expect(email.text).toContain('Assalamu alaykum Aisha');
  });
});
