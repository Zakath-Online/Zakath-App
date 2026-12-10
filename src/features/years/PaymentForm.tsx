'use client';

import { useActionState } from 'react';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { recordPayment } from './actions';

export function PaymentForm({
  yearId,
  currency,
  today,
}: {
  yearId: string;
  currency: string;
  today: string;
}) {
  const [state, action, pending] = useActionState(recordPayment, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[10rem_1fr]">
      <input type="hidden" name="yearId" value={yearId} />
      <TextField
        id="paidOn"
        name="paidOn"
        type="date"
        label="Date paid"
        defaultValue={today}
        max={today}
        error={state.errors?.paidOn}
        required
      />
      <TextField
        id="amount"
        name="amount"
        label={`Amount (${currency})`}
        inputMode="decimal"
        error={state.errors?.amount}
        required
      />
      <TextField
        id="note"
        name="note"
        label="Note (optional)"
        placeholder="e.g. Local food bank"
        maxLength={200}
        error={state.errors?.note}
        className="sm:col-span-2"
      />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Record payment'}
        </Button>
      </div>
    </form>
  );
}
