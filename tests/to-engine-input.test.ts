import { calculateZakat } from '@zakath-online/engine';
import { describe, expect, it } from 'vitest';
import {
  foreignCurrencies,
  needsMetalPrice,
  toEngineInput,
} from '@/features/calculation/to-engine-input';
import type { Holding, Liability } from '@/features/records/records';

const updatedAt = new Date('2026-12-01');
const holdings: Holding[] = [
  {
    id: 'h1',
    category: 'cash_and_savings',
    kind: 'value',
    currency: 'LKR',
    label: 'Bank',
    amount: '100000',
    updatedAt,
  },
  {
    id: 'h2',
    category: 'gold',
    kind: 'weight',
    currency: 'LKR',
    label: '',
    grams: '24',
    updatedAt,
  },
  {
    id: 'h3',
    category: 'shares_and_investments',
    kind: 'value',
    currency: 'USD',
    label: 'Fund',
    amount: '500',
    updatedAt,
  },
];
const liabilities: Liability[] = [
  {
    id: 'l1',
    category: 'debt_due_now',
    currency: 'LKR',
    label: 'Loan',
    amount: '20000',
    updatedAt,
  },
];
const now = new Date('2026-12-10T09:00:00Z');

describe('toEngineInput', () => {
  const input = toEngineInput({
    assessmentDate: '2026-12-10',
    baseCurrency: 'LKR',
    holdings,
    liabilities,
    prices: { goldPerGram: '42000', rates: { USD: '300', LKR: '1' } },
    hawl: 'yes',
    now,
  });

  it('maps value and weight holdings', () => {
    expect(input.assets).toEqual([
      {
        id: 'h1',
        category: 'cash_and_savings',
        label: 'Bank',
        value: { amount: '100000', currency: 'LKR' },
      },
      { id: 'h2', category: 'gold', weight: { metal: 'gold', grams: '24' } },
      {
        id: 'h3',
        category: 'shares_and_investments',
        label: 'Fund',
        value: { amount: '500', currency: 'USD' },
      },
    ]);
  });

  it('records manual prices with their source and time', () => {
    expect(input.metalPrices).toEqual([
      expect.objectContaining({
        metal: 'gold',
        pricePerGram: '42000',
        currency: 'LKR',
        asOf: now.toISOString(),
      }),
    ]);
    expect(input.exchangeRates).toEqual([
      expect.objectContaining({
        base: 'USD',
        quote: 'LKR',
        rate: '300',
        source: { provider: 'manual-entry', retrievedAt: now.toISOString() },
      }),
    ]);
  });

  it('declares hawl only when answered', () => {
    expect(input.hawl).toEqual({ userAttestsComplete: true });
    const unsure = toEngineInput({
      assessmentDate: '2026-12-10',
      baseCurrency: 'LKR',
      holdings,
      liabilities,
      prices: { rates: {} },
      hawl: 'unsure',
      now,
    });
    expect(unsure.hawl).toBeUndefined();
  });

  it('is accepted by the engine, which fails closed without a methodology', () => {
    const result = calculateZakat(input, null);
    expect(result.status).toBe('blocked');
    expect(result.authoritative).toBe(false);
    expect(result.issues.map((i) => i.code)).toContain('METHODOLOGY_NOT_SELECTED');
  });
});

describe('price needs', () => {
  it('lists foreign currencies and metals needing a price', () => {
    expect(foreignCurrencies('LKR', holdings, liabilities)).toEqual(['USD']);
    expect(needsMetalPrice(holdings, 'gold')).toBe(true);
    expect(needsMetalPrice(holdings, 'silver')).toBe(false);
  });
});
