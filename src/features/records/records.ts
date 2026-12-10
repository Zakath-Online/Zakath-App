import {
  ASSET_CATEGORIES,
  LIABILITY_CATEGORIES,
  type AssetCategory,
  type LiabilityCategory,
} from '@zakath-online/engine';
import { normalizeAmount } from '@/lib/amount';

/** Decrypted contents of a holding's payload. */
export interface HoldingPayload {
  label: string;
  /** Present when kind is `value`. */
  amount?: string;
  /** Present when kind is `weight`: grams of gold or silver. */
  grams?: string;
}

export interface Holding extends HoldingPayload {
  id: string;
  category: AssetCategory;
  kind: 'value' | 'weight';
  currency: string;
  updatedAt: Date;
  /** Set when the record was removed from the user's list. */
  archivedAt?: Date;
}

export interface LiabilityPayload {
  label: string;
  amount: string;
  /** Optional regular repayment, used to suggest next year's balance. */
  monthlyInstalment?: string;
}

export interface Liability extends LiabilityPayload {
  id: string;
  category: LiabilityCategory;
  currency: string;
  updatedAt: Date;
  /** Set when the record was removed from the user's list. */
  archivedAt?: Date;
}

export type FieldErrors = Partial<Record<string, string>>;

type Parsed<T> = { ok: true; value: T } | { ok: false; errors: FieldErrors };

const MAX_LABEL = 80;
const isAssetCategory = (v: string): v is AssetCategory =>
  (ASSET_CATEGORIES as readonly string[]).includes(v);
const isLiabilityCategory = (v: string): v is LiabilityCategory =>
  (LIABILITY_CATEGORIES as readonly string[]).includes(v);

function text(form: FormData, name: string) {
  return String(form.get(name) ?? '').trim();
}

export function parseHoldingForm(
  form: FormData,
  currencies: readonly string[],
): Parsed<
  { category: AssetCategory; kind: 'value' | 'weight'; currency: string } & HoldingPayload
> {
  const errors: FieldErrors = {};
  const category = text(form, 'category');
  const currency = text(form, 'currency').toUpperCase();
  const label = text(form, 'label');
  const isMetal = category === 'gold' || category === 'silver';
  const kind = isMetal && text(form, 'kind') === 'weight' ? 'weight' : 'value';

  if (!isAssetCategory(category)) errors.category = 'Choose a type.';
  if (!currencies.includes(currency)) errors.currency = 'Choose a currency.';
  if (label.length > MAX_LABEL) errors.label = `Use at most ${MAX_LABEL} characters.`;

  let amount: string | undefined;
  let grams: string | undefined;
  if (kind === 'weight') {
    grams = normalizeAmount(text(form, 'grams'), 3);
    if (!grams) errors.grams = 'Enter the weight in grams, for example 23.5.';
  } else {
    amount = normalizeAmount(text(form, 'amount'));
    if (!amount) errors.amount = 'Enter an amount, for example 25000 or 1,250.50.';
  }

  if (Object.keys(errors).length > 0 || !isAssetCategory(category)) return { ok: false, errors };
  return {
    ok: true,
    value: {
      category,
      kind,
      currency,
      label,
      ...(amount ? { amount } : {}),
      ...(grams ? { grams } : {}),
    },
  };
}

export function parseLiabilityForm(
  form: FormData,
  currencies: readonly string[],
): Parsed<{ category: LiabilityCategory; currency: string } & LiabilityPayload> {
  const errors: FieldErrors = {};
  const category = text(form, 'category');
  const currency = text(form, 'currency').toUpperCase();
  const label = text(form, 'label');
  const amount = normalizeAmount(text(form, 'amount'));
  const instalmentText = text(form, 'monthlyInstalment');
  const monthlyInstalment = instalmentText ? normalizeAmount(instalmentText) : undefined;

  if (!isLiabilityCategory(category)) errors.category = 'Choose a type.';
  if (!currencies.includes(currency)) errors.currency = 'Choose a currency.';
  if (label.length > MAX_LABEL) errors.label = `Use at most ${MAX_LABEL} characters.`;
  if (!amount) errors.amount = 'Enter the amount you owe, for example 150000.';
  if (instalmentText && !monthlyInstalment) {
    errors.monthlyInstalment = 'Enter a monthly amount, or leave this empty.';
  }

  if (Object.keys(errors).length > 0 || !isLiabilityCategory(category) || !amount) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      category,
      currency,
      label,
      amount,
      ...(monthlyInstalment ? { monthlyInstalment } : {}),
    },
  };
}
