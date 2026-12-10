// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { listCountries, listCurrencies, parseProfile } from '@/features/profile/profile';

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [k, v] of Object.entries(values)) data.set(k, v);
  return data;
}

describe('country and currency lists', () => {
  it('lists real countries and excludes groupings', () => {
    const codes = listCountries().map((c) => c.code);
    expect(codes).toEqual(expect.arrayContaining(['GB', 'LK', 'MY', 'SA', 'US']));
    expect(codes).not.toContain('EU');
    expect(codes).not.toContain('UN');
  });

  it('lists only currencies the engine supports', () => {
    expect(listCurrencies().map((c) => c.code)).not.toContain('XAU');
    expect(listCurrencies().map((c) => c.code)).toEqual(
      expect.arrayContaining(['GBP', 'LKR', 'MYR', 'SAR', 'USD']),
    );
  });
});

describe('parseProfile', () => {
  it('accepts a complete profile', () => {
    const result = parseProfile(
      form({
        country: 'gb',
        baseCurrency: 'gbp',
        hawlMonth: '9',
        hawlDay: '1',
        remindersEnabled: 'on',
      }),
    );
    expect(result).toEqual({
      ok: true,
      value: {
        country: 'GB',
        baseCurrency: 'GBP',
        hawlMonth: 9,
        hawlDay: 1,
        remindersEnabled: true,
      },
    });
  });

  it('reports each invalid field', () => {
    const result = parseProfile(
      form({ country: 'XX', baseCurrency: 'ABC', hawlMonth: '13', hawlDay: '1' }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok)
      expect(Object.keys(result.errors).sort()).toEqual(['baseCurrency', 'country', 'hawlMonth']);
  });

  it('treats a missing reminders box as off', () => {
    const result = parseProfile(
      form({ country: 'LK', baseCurrency: 'LKR', hawlMonth: '1', hawlDay: '10' }),
    );
    expect(result.ok && result.value.remindersEnabled).toBe(false);
  });
});
