import { describe, expect, it } from 'vitest';
import { parseHoldingForm, parseLiabilityForm } from '@/features/records/records';

const currencies = ['GBP', 'LKR'];

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return data;
}

describe('parseHoldingForm', () => {
  it('accepts a value holding', () => {
    expect(
      parseHoldingForm(
        form({
          category: 'cash_and_savings',
          currency: 'gbp',
          label: ' Savings ',
          amount: '1,200',
        }),
        currencies,
      ),
    ).toEqual({
      ok: true,
      value: {
        category: 'cash_and_savings',
        kind: 'value',
        currency: 'GBP',
        label: 'Savings',
        amount: '1200',
      },
    });
  });

  it('accepts gold by weight', () => {
    const result = parseHoldingForm(
      form({ category: 'gold', kind: 'weight', currency: 'LKR', label: '', grams: '23.5' }),
      currencies,
    );
    expect(result).toMatchObject({ ok: true, value: { kind: 'weight', grams: '23.5' } });
  });

  it('ignores weight for categories that are not metals', () => {
    const result = parseHoldingForm(
      form({ category: 'cryptocurrency', kind: 'weight', currency: 'GBP', amount: '10' }),
      currencies,
    );
    expect(result).toMatchObject({ ok: true, value: { kind: 'value', amount: '10' } });
  });

  it('reports invalid fields', () => {
    const result = parseHoldingForm(
      form({ category: 'cars', currency: 'XYZ', amount: '-1', label: 'x'.repeat(81) }),
      currencies,
    );
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(Object.keys(result.errors).sort()).toEqual([
        'amount',
        'category',
        'currency',
        'label',
      ]);
  });
});

describe('parseLiabilityForm', () => {
  it('accepts a debt with an optional instalment', () => {
    expect(
      parseLiabilityForm(
        form({
          category: 'debt_due_now',
          currency: 'LKR',
          label: 'Car loan',
          amount: '500000',
          monthlyInstalment: '25,000',
        }),
        currencies,
      ),
    ).toEqual({
      ok: true,
      value: {
        category: 'debt_due_now',
        currency: 'LKR',
        label: 'Car loan',
        amount: '500000',
        monthlyInstalment: '25000',
      },
    });
  });

  it('rejects a bad instalment but allows none', () => {
    const bad = parseLiabilityForm(
      form({ category: 'other', currency: 'GBP', amount: '5', monthlyInstalment: 'abc' }),
      currencies,
    );
    expect(bad.ok).toBe(false);
    const none = parseLiabilityForm(
      form({ category: 'other', currency: 'GBP', amount: '5' }),
      currencies,
    );
    expect(none.ok).toBe(true);
  });
});
