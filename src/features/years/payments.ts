import { normalizeAmount } from '@/lib/amount';

export type PaymentResult =
  | { ok: true; value: { paidOn: string; amount: string; note: string } }
  | { ok: false; errors: Record<string, string> };

const MAX_NOTE = 200;

export function parsePayment(form: FormData, today: string): PaymentResult {
  const errors: Record<string, string> = {};
  const paidOn = String(form.get('paidOn') ?? '');
  const amount = normalizeAmount(String(form.get('amount') ?? ''));
  const note = String(form.get('note') ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn) || Number.isNaN(Date.parse(paidOn))) {
    errors.paidOn = 'Enter the date you paid.';
  } else if (paidOn > today) {
    errors.paidOn = 'The date cannot be in the future.';
  }
  if (!amount || amount === '0') errors.amount = 'Enter the amount you paid.';
  if (note.length > MAX_NOTE) errors.note = `Use at most ${MAX_NOTE} characters.`;
  return Object.keys(errors).length > 0 || !amount
    ? { ok: false, errors }
    : { ok: true, value: { paidOn, amount, note } };
}

/** Basic shape check of a calculation the browser sends to be stored. */
export function isStorableCalculation(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const { result, summaries, prices } = value as Record<string, unknown>;
  if (typeof result !== 'object' || result === null || !Array.isArray(summaries)) return false;
  if (typeof prices !== 'object' || prices === null) return false;
  const r = result as Record<string, unknown>;
  return (
    typeof r.engineVersion === 'string' &&
    ['computed', 'below_nisab', 'hawl_not_complete', 'blocked'].includes(String(r.status)) &&
    typeof r.authoritative === 'boolean' &&
    Object.values(prices).every((p) => typeof p === 'string')
  );
}
