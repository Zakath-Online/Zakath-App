import { describe, expect, it } from 'vitest';
import { isStorableCalculation, parsePayment } from '@/features/years/payments';

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return data;
}

describe('parsePayment', () => {
  it('accepts a payment', () => {
    expect(
      parsePayment(form({ paidOn: '2026-12-01', amount: '2,500', note: ' Masjid ' }), '2026-12-10'),
    ).toEqual({
      ok: true,
      value: { paidOn: '2026-12-01', amount: '2500', note: 'Masjid' },
    });
  });

  it('rejects future dates, zero amounts and long notes', () => {
    const result = parsePayment(
      form({ paidOn: '2027-01-01', amount: '0', note: 'x'.repeat(201) }),
      '2026-12-10',
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(['amount', 'note', 'paidOn']);
  });
});

describe('isStorableCalculation', () => {
  const valid = {
    result: { engineVersion: '0.1.0', status: 'blocked', authoritative: false },
    summaries: [],
    prices: { goldPerGram: '100' },
  };

  it('accepts an engine result', () => expect(isStorableCalculation(valid)).toBe(true));

  it('rejects anything else', () => {
    expect(isStorableCalculation(null)).toBe(false);
    expect(isStorableCalculation({ ...valid, result: { ...valid.result, status: 'paid' } })).toBe(
      false,
    );
    expect(isStorableCalculation({ ...valid, prices: { gold: 5 } })).toBe(false);
  });
});
