import { describe, expect, it } from 'vitest';
import { formatAmount, normalizeAmount } from '@/lib/amount';

describe('normalizeAmount', () => {
  it.each([
    ['1,250.50', '1250.50'],
    [' 0025 ', '25'],
    ['0.5', '0.5'],
    ['0', '0'],
  ])('accepts %s', (raw, expected) => expect(normalizeAmount(raw)).toBe(expected));

  it.each(['', '-5', '1.2345', 'abc', '1e5', '.5'])('rejects %s', (raw) =>
    expect(normalizeAmount(raw)).toBeUndefined(),
  );

  it('allows more decimals when asked', () =>
    expect(normalizeAmount('1.12345', 6)).toBe('1.12345'));
});

describe('formatAmount', () => {
  it('groups thousands without float conversion', () => {
    expect(formatAmount('12345678.905', 'LKR')).toBe('LKR 12,345,678.905');
    expect(formatAmount('999')).toBe('999');
  });
});
