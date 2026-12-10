import { CURRENCY_MINOR_UNITS } from '@zakath-online/engine';
import { isValidAnchor } from '@/lib/hijri';

export interface ProfileInput {
  country: string;
  baseCurrency: string;
  hawlMonth: number;
  hawlDay: number;
  remindersEnabled: boolean;
}

export type ProfileField = keyof ProfileInput;

export type ProfileResult =
  { ok: true; value: ProfileInput } | { ok: false; errors: Partial<Record<ProfileField, string>> };

// Region codes that Intl names but that are not countries.
const NOT_COUNTRIES = new Set(['EU', 'EZ', 'UN', 'QO', 'XA', 'XB', 'ZZ']);

let countryCache: { code: string; name: string }[] | undefined;

/** ISO 3166-1 alpha-2 countries, named in British English, sorted by name. */
export function listCountries(): { code: string; name: string }[] {
  if (countryCache) return countryCache;
  const names = new Intl.DisplayNames(['en-GB'], { type: 'region', fallback: 'none' });
  const result: { code: string; name: string }[] = [];
  for (let a = 65; a <= 90; a++) {
    for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      const name = names.of(code);
      if (name && !NOT_COUNTRIES.has(code)) result.push({ code, name });
    }
  }
  countryCache = result.sort((x, y) => x.name.localeCompare(y.name, 'en-GB'));
  return countryCache;
}

let currencyCache: { code: string; name: string }[] | undefined;

/** ISO 4217 currencies Zakath-Engine can round, with their English names, sorted by code. */
export function listCurrencies(): { code: string; name: string }[] {
  if (currencyCache) return currencyCache;
  const names = new Intl.DisplayNames(['en-GB'], { type: 'currency' });
  currencyCache = Object.keys(CURRENCY_MINOR_UNITS)
    .sort()
    .map((code) => ({ code, name: names.of(code) ?? code }));
  return currencyCache;
}

export function parseProfile(form: FormData): ProfileResult {
  const country = String(form.get('country') ?? '').toUpperCase();
  const baseCurrency = String(form.get('baseCurrency') ?? '').toUpperCase();
  const hawlMonth = Number(form.get('hawlMonth'));
  const hawlDay = Number(form.get('hawlDay'));
  const remindersEnabled = form.get('remindersEnabled') === 'on';

  const errors: Partial<Record<ProfileField, string>> = {};
  if (!listCountries().some((c) => c.code === country)) errors.country = 'Choose your country.';
  if (!listCurrencies().some((c) => c.code === baseCurrency)) {
    errors.baseCurrency = 'Choose your main currency.';
  }
  if (!isValidAnchor({ month: hawlMonth, day: hawlDay })) {
    errors.hawlMonth = 'Choose the Hijri month and day of your Zakat year.';
  }

  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, value: { country, baseCurrency, hawlMonth, hawlDay, remindersEnabled } };
}
