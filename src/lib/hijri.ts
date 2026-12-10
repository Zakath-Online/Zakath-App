/**
 * Hijri (Umm al-Qura) date helpers for the hawl date, using the calendar built into Intl.
 *
 * Umm al-Qura is a calculated calendar. Where a user's local moon sighting differs, the
 * Gregorian date shown here may be a day out; the UI says so and lets them adjust.
 */

export const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qa'dah",
  'Dhu al-Hijjah',
] as const;

export interface HijriDate {
  year: number;
  month: number;
  day: number;
}

export interface HijriAnchor {
  month: number;
  day: number;
}

const DAY_MS = 86_400_000;

const formatter = new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura-nu-latn', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

/** Converts a UTC calendar date to its Umm al-Qura Hijri date. */
export function toHijri(date: Date): HijriDate {
  const parts = formatter.formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  return { year: part('year'), month: part('month'), day: part('day') };
}

export function isValidAnchor(anchor: HijriAnchor): boolean {
  return (
    Number.isInteger(anchor.month) &&
    Number.isInteger(anchor.day) &&
    anchor.month >= 1 &&
    anchor.month <= 12 &&
    anchor.day >= 1 &&
    anchor.day <= 30
  );
}

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * The first Gregorian date on or after `from` that falls on the anchor's Hijri month and day.
 * When the anchor is the 30th and that month has 29 days, its last day is used.
 */
export function nextHawlDate(anchor: HijriAnchor, from: Date): Date {
  if (!isValidAnchor(anchor)) throw new RangeError('Invalid Hijri month or day');
  let day = startOfUtcDay(from);
  // A Hijri year has at most 355 days, so the anchor recurs within this window.
  for (let i = 0; i < 400; i++, day = new Date(day.getTime() + DAY_MS)) {
    const h = toHijri(day);
    if (h.month !== anchor.month) continue;
    if (h.day === anchor.day) return day;
    const tomorrow = toHijri(new Date(day.getTime() + DAY_MS));
    if (h.day < anchor.day && tomorrow.month !== anchor.month) return day;
  }
  throw new Error('No matching Hijri date found');
}

/** Whole days from `from` to the next hawl date (0 on the day itself). */
export function daysUntilHawl(anchor: HijriAnchor, from: Date): number {
  return Math.round(
    (nextHawlDate(anchor, from).getTime() - startOfUtcDay(from).getTime()) / DAY_MS,
  );
}

export function formatAnchor(anchor: HijriAnchor): string {
  return `${anchor.day} ${HIJRI_MONTHS[anchor.month - 1]}`;
}
