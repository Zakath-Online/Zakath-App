import { describe, expect, it } from 'vitest';
import type { Holding, Liability } from '@/features/records/records';
import {
  parseReview,
  reviewableHawlDate,
  suggestBalance,
  toIsoDate,
  wholeMonthsBetween,
} from '@/features/years/review';
import { compareYears, type SnapshotEntry } from '@/features/years/snapshot';

const ramadan1 = { month: 9, day: 1 };

describe('reviewableHawlDate', () => {
  it('offers the coming hawl date within 30 days', () => {
    expect(toIsoDate(reviewableHawlDate(ramadan1, new Date('2027-01-20')))).toBe('2027-02-08');
  });

  it('offers the last passed hawl date when the next is far away', () => {
    expect(toIsoDate(reviewableHawlDate(ramadan1, new Date('2026-12-10')))).toBe('2026-02-18');
  });
});

describe('wholeMonthsBetween', () => {
  it('counts complete months only', () => {
    expect(wholeMonthsBetween(new Date('2026-01-15'), new Date('2026-04-14'))).toBe(2);
    expect(wholeMonthsBetween(new Date('2026-01-15'), new Date('2026-04-15'))).toBe(3);
    expect(wholeMonthsBetween(new Date('2026-05-01'), new Date('2026-04-01'))).toBe(0);
  });
});

const loan: Liability = {
  id: 'l1',
  category: 'debt_due_now',
  currency: 'LKR',
  label: 'Car loan',
  amount: '300000',
  monthlyInstalment: '25000',
  updatedAt: new Date('2026-01-10'),
};

describe('suggestBalance', () => {
  it('subtracts repayments since the last update', () => {
    expect(suggestBalance(loan, new Date('2026-07-10'))).toBe('150000');
  });

  it('never goes below zero', () => {
    expect(suggestBalance(loan, new Date('2028-01-10'))).toBe('0');
  });

  it('keeps the balance when no repayment is recorded', () => {
    const noInstalment: Liability = { ...loan, monthlyInstalment: undefined };
    expect(suggestBalance(noInstalment, new Date('2027-01-10'))).toBe('300000');
  });
});

const gold: Holding = {
  id: 'h1',
  category: 'gold',
  kind: 'weight',
  currency: 'LKR',
  label: 'Bangles',
  grams: '24',
  updatedAt: new Date('2026-01-01'),
};

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return data;
}

describe('parseReview', () => {
  it('reads an answer for every record', () => {
    const result = parseReview(
      form({ 'action-h1': 'same', 'action-l1': 'changed', 'value-l1': '120,000' }),
      [gold],
      [loan],
    );
    expect(result).toEqual({
      ok: true,
      decisions: [
        { recordType: 'holding', recordId: 'h1', action: 'same' },
        { recordType: 'liability', recordId: 'l1', action: 'changed', value: '120000' },
      ],
    });
  });

  it('requires an answer and a value when changed', () => {
    const result = parseReview(form({ 'action-l1': 'changed', 'value-l1': '' }), [gold], [loan]);
    expect(result).toEqual({
      ok: false,
      errors: { h1: 'Choose an answer.', l1: 'Enter the new amount.' },
    });
  });
});

describe('compareYears', () => {
  const entry = (over: Partial<SnapshotEntry>): SnapshotEntry => ({
    recordType: 'holding',
    recordId: 'h1',
    change: 'unchanged',
    category: 'cash_and_savings',
    currency: 'LKR',
    label: 'Bank',
    kind: 'value',
    amount: '100',
    ...over,
  });

  it('lines up items across years', () => {
    const rows = compareYears(
      [
        entry({ amount: '150', change: 'updated' }),
        entry({ recordId: 'h2', label: 'New', change: 'added', amount: '5' }),
      ],
      [entry({}), entry({ recordId: 'h3', label: 'Sold', amount: '9' })],
    );
    expect(rows).toEqual([
      expect.objectContaining({ recordId: 'h1', previous: '100', current: '150' }),
      expect.objectContaining({ recordId: 'h3', previous: '9' }),
      expect.objectContaining({ recordId: 'h2', current: '5' }),
    ]);
    expect(rows[1]).not.toHaveProperty('current');
  });

  it('shows grams for metal by weight', () => {
    const [row] = compareYears([entry({ kind: 'weight', grams: '24', category: 'gold' })], []);
    expect(row).toMatchObject({ unit: 'g', current: '24' });
  });
});
