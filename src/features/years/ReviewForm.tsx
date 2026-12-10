'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { inputClass } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { FormMessage } from '@/features/auth/FormMessage';
import { categoryLabel } from '@/features/records/categories';
import { formatAmount } from '@/lib/amount';
import { submitReview } from './actions';
import type { ReviewAction } from './review';

export interface ReviewItem {
  id: string;
  recordType: 'holding' | 'liability';
  category: string;
  label: string;
  /** What is recorded now, formatted. */
  current: string;
  /** Unit for the new value: grams or a currency. */
  unit: string;
  /** Prefilled when "changed" is chosen: suggested balance or the current value. */
  suggested: string;
  hint?: string;
}

const ANSWERS: Record<'holding' | 'liability', { value: ReviewAction; label: string }[]> = {
  holding: [
    { value: 'same', label: 'Same as before' },
    { value: 'changed', label: 'Changed' },
    { value: 'removed', label: 'No longer have it' },
  ],
  liability: [
    { value: 'same', label: 'Same as before' },
    { value: 'changed', label: 'New balance' },
    { value: 'removed', label: 'Paid off' },
  ],
};

function ReviewRow({ item, error }: { item: ReviewItem; error?: string }) {
  const [action, setAction] = useState<ReviewAction | undefined>(undefined);
  const name = item.label || categoryLabel(item.category);
  return (
    <fieldset
      className="space-y-3 border-b border-sand py-4 last:border-0"
      aria-invalid={error ? true : undefined}
    >
      <legend className="sr-only">{name}</legend>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-medium text-ink">
          {name}
          {item.label && (
            <span className="block text-sm font-normal text-muted">
              {categoryLabel(item.category)}
            </span>
          )}
        </p>
        <p className="tabular-nums text-muted">{item.current}</p>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {ANSWERS[item.recordType].map((a) => (
          <label key={a.value} className="flex items-center gap-2">
            <input
              type="radio"
              name={`action-${item.id}`}
              value={a.value}
              onChange={() => setAction(a.value)}
              className="size-4 accent-emerald-900"
            />
            {a.label}
          </label>
        ))}
      </div>
      {action === 'changed' && (
        <div>
          <label htmlFor={`value-${item.id}`} className="block text-sm font-medium text-ink">
            New {item.unit === 'g' ? 'weight (grams)' : `amount (${item.unit})`}
          </label>
          {item.hint && <p className="mt-1 text-sm text-muted">{item.hint}</p>}
          <input
            id={`value-${item.id}`}
            name={`value-${item.id}`}
            inputMode="decimal"
            defaultValue={item.suggested}
            className={`${inputClass} mt-1.5 max-w-xs`}
          />
        </div>
      )}
      {error && <p className="text-sm font-medium text-danger">{error}</p>}
    </fieldset>
  );
}

export function ReviewForm({
  yearId,
  holdings,
  liabilities,
}: {
  yearId: string;
  holdings: ReviewItem[];
  liabilities: ReviewItem[];
}) {
  const [state, action, pending] = useActionState(submitReview, {});
  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="yearId" value={yearId} />
      {state.errors && (
        <FormMessage tone="error">
          {state.errors.form ?? 'Please answer every item below.'}
        </FormMessage>
      )}
      <section className="space-y-2">
        <h2 className="text-2xl">What you own</h2>
        {holdings.length === 0 && <p className="text-muted">Nothing recorded yet.</p>}
        {holdings.map((item) => (
          <ReviewRow key={item.id} item={item} error={state.errors?.[item.id]} />
        ))}
        <p className="text-sm">
          Anything new?{' '}
          <Link href="/assets/new" className="text-emerald-700 underline">
            Add it
          </Link>{' '}
          first, then come back to this page.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-2xl">What you owe</h2>
        {liabilities.length === 0 && <p className="text-muted">No debts recorded.</p>}
        {liabilities.map((item) => (
          <ReviewRow key={item.id} item={item} error={state.errors?.[item.id]} />
        ))}
        <p className="text-sm">
          New debt?{' '}
          <Link href="/debts/new" className="text-emerald-700 underline">
            Add it
          </Link>{' '}
          first.
        </p>
      </section>
      <Button type="submit" disabled={pending}>
        {pending ? 'Saving…' : 'Confirm and continue'}
      </Button>
    </form>
  );
}

export function formatRecordValue(value: string, unit: string) {
  return unit === 'g' ? `${formatAmount(value)} g` : formatAmount(value, unit);
}
