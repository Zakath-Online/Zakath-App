import { describe, expect, it } from 'vitest';
import { decodeHandoff, encodeHandoff, parseHandoff } from '@/features/import/handoff';

const currencies = ['LKR', 'GBP'];
const payload = {
  v: 1,
  currency: 'LKR',
  assets: [{ category: 'cash_and_savings', label: 'Bank – ස', amount: '1,000' }],
  liabilities: [{ category: 'debt_due_now', amount: '50' }],
};

describe('hand-off', () => {
  it('round-trips Unicode labels through base64url', () => {
    const encoded = encodeHandoff(payload);
    expect(encoded).toMatch(/^[\w-]+$/);
    expect(decodeHandoff(encoded)).toEqual(payload);
  });

  it('parses a valid payload', () => {
    expect(parseHandoff(payload, currencies)).toEqual({
      currency: 'LKR',
      holdings: [{ category: 'cash_and_savings', label: 'Bank – ස', amount: '1000' }],
      liabilities: [{ category: 'debt_due_now', label: '', amount: '50' }],
    });
  });

  it.each([
    ['wrong version', { ...payload, v: 2 }],
    ['unknown currency', { ...payload, currency: 'XYZ' }],
    ['unknown category', { ...payload, assets: [{ category: 'cars', amount: '1' }] }],
    ['bad amount', { ...payload, assets: [{ category: 'gold', amount: '-1' }] }],
    [
      'too many entries',
      { ...payload, assets: Array(101).fill({ category: 'gold', amount: '1' }) },
    ],
    ['not an object', 'hello'],
  ])('rejects %s', (_, value) => expect(parseHandoff(value, currencies)).toBeUndefined());

  it('returns undefined for garbage', () => expect(decodeHandoff('!!!')).toBeUndefined());
});
