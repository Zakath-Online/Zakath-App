import type { Holding, Liability } from '@/features/records/records';
import { compareAmounts, multiplyAmount, normalizeAmount, subtractAmounts } from '@/lib/amount';
import { nextHawlDate, type HijriAnchor } from '@/lib/hijri';

const DAY_MS = 86_400_000;
/** How early before the hawl date a review can start. */
export const REVIEW_WINDOW_DAYS = 30;

/**
 * The hawl date a review should be for today: the coming one if it is within the review
 * window, otherwise the most recent one that has passed (a late review).
 */
export function reviewableHawlDate(anchor: HijriAnchor, today: Date): Date {
  const next = nextHawlDate(anchor, today);
  if (next.getTime() - today.getTime() <= REVIEW_WINDOW_DAYS * DAY_MS) return next;
  return nextHawlDate(anchor, new Date(today.getTime() - 355 * DAY_MS));
}

export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Whole calendar months from `from` to `to` (0 if `to` is earlier). */
export function wholeMonthsBetween(from: Date, to: Date): number {
  let months =
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
  if (to.getUTCDate() < from.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

/**
 * A suggested balance for a debt at the review: the recorded balance less the monthly
 * repayments since it was last updated, never below zero. The user always confirms it.
 */
export function suggestBalance(liability: Liability, at: Date): string {
  if (!liability.monthlyInstalment) return liability.amount;
  const months = wholeMonthsBetween(liability.updatedAt, at);
  const repaid = multiplyAmount(liability.monthlyInstalment, months);
  const left = subtractAmounts(liability.amount, repaid);
  return compareAmounts(left, '0') < 0 ? '0' : left;
}

export type ReviewAction = 'same' | 'changed' | 'removed';

export interface ReviewDecision {
  recordType: 'holding' | 'liability';
  recordId: string;
  action: ReviewAction;
  /** New amount or grams when changed. */
  value?: string;
}

export type ReviewResult =
  { ok: true; decisions: ReviewDecision[] } | { ok: false; errors: Record<string, string> };

/**
 * Reads the review form: for each record, `action-<id>` (same, changed or removed) and,
 * when changed, `value-<id>`.
 */
export function parseReview(
  form: FormData,
  holdings: Holding[],
  liabilities: Liability[],
): ReviewResult {
  const errors: Record<string, string> = {};
  const decisions: ReviewDecision[] = [];
  const records = [
    ...holdings.map((h) => ({ recordType: 'holding' as const, id: h.id })),
    ...liabilities.map((l) => ({ recordType: 'liability' as const, id: l.id })),
  ];
  for (const { recordType, id } of records) {
    const action = String(form.get(`action-${id}`) ?? '');
    if (action !== 'same' && action !== 'changed' && action !== 'removed') {
      errors[id] = 'Choose an answer.';
      continue;
    }
    if (action === 'changed') {
      const value = normalizeAmount(String(form.get(`value-${id}`) ?? ''));
      if (!value) {
        errors[id] = 'Enter the new amount.';
        continue;
      }
      decisions.push({ recordType, recordId: id, action, value });
    } else {
      decisions.push({ recordType, recordId: id, action });
    }
  }
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, decisions };
}
