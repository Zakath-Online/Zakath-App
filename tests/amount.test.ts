import { describe, expect, it } from 'vitest';
import {
  compareAmounts,
  formatAmount,
  multiplyAmount,
  normalizeAmount,
  subtractAmounts,
  sumAmounts,
} from '@/lib/amount';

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

describe('decimal bookkeeping', () => {
  it('sums exactly', () => {
    expect(sumAmounts(['0.1', '0.2'])).toBe('0.3');
    expect(sumAmounts(['1250.50', '10', '0.005'])).toBe('1260.505');
    expect(sumAmounts([])).toBe('0');
  });

  it('subtracts, allowing negatives', () => {
    expect(subtractAmounts('100', '0.01')).toBe('99.99');
    expect(subtractAmounts('5', '7.5')).toBe('-2.5');
    expect(subtractAmounts('3.10', '3.1')).toBe('0');
  });

  it('multiplies by a whole number', () => {
    expect(multiplyAmount('25000.5', 12)).toBe('300006');
    expect(() => multiplyAmount('1', 1.5)).toThrow(RangeError);
  });

  it('compares', () => {
    expect(compareAmounts('10.0', '10')).toBe(0);
    expect(compareAmounts('9.99', '10')).toBe(-1);
    expect(compareAmounts('10.01', '10')).toBe(1);
  });
});
