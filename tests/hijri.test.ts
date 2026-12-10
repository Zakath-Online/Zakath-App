// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { daysUntilHawl, formatAnchor, isValidAnchor, nextHawlDate, toHijri } from '@/lib/hijri';

const iso = (d: Date) => d.toISOString().slice(0, 10);

describe('toHijri', () => {
  it('converts with the Umm al-Qura calendar', () => {
    expect(toHijri(new Date('2026-02-18'))).toEqual({ year: 1447, month: 9, day: 1 });
  });
});

describe('nextHawlDate', () => {
  it('finds the next occurrence of the anchor', () => {
    expect(iso(nextHawlDate({ month: 9, day: 1 }, new Date('2026-12-10')))).toBe('2027-02-08');
  });

  it('returns the same day when today is the hawl date', () => {
    expect(iso(nextHawlDate({ month: 9, day: 1 }, new Date('2027-02-08T15:00:00Z')))).toBe(
      '2027-02-08',
    );
  });

  it('uses the last day of a 29-day month for an anchor on the 30th', () => {
    // Ramadan 1448 has 29 days in Umm al-Qura: 29 Ramadan is 2027-03-08.
    expect(iso(nextHawlDate({ month: 9, day: 30 }, new Date('2027-02-20')))).toBe('2027-03-08');
  });

  it('rejects an invalid anchor', () => {
    expect(() => nextHawlDate({ month: 13, day: 1 }, new Date())).toThrow(RangeError);
  });
});

describe('helpers', () => {
  it('counts days until the hawl date', () => {
    expect(daysUntilHawl({ month: 9, day: 1 }, new Date('2027-02-01'))).toBe(7);
  });

  it('validates anchors', () => {
    expect(isValidAnchor({ month: 1, day: 30 })).toBe(true);
    expect(isValidAnchor({ month: 0, day: 1 })).toBe(false);
    expect(isValidAnchor({ month: 1, day: 1.5 })).toBe(false);
  });

  it('formats an anchor', () => {
    expect(formatAnchor({ month: 9, day: 1 })).toBe('1 Ramadan');
  });
});
