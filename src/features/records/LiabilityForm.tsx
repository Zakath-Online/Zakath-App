'use client';

import { useActionState, useState } from 'react';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { FormMessage } from '@/features/auth/FormMessage';
import { saveLiability } from './actions';
import { LIABILITY_CATEGORY_INFO } from './categories';
import type { Liability } from './records';

export function LiabilityForm({
  liability,
  currencies,
  defaultCurrency,
}: {
  liability?: Liability;
  currencies: string[];
  defaultCurrency: string;
}) {
  const [state, action, pending] = useActionState(saveLiability, {});
  const [category, setCategory] = useState<string>(liability?.category ?? 'debt_due_now');
  const info = LIABILITY_CATEGORY_INFO.find((c) => c.id === category);

  return (
    <form action={action} className="space-y-5">
      {state.errors?.form && <FormMessage tone="error">{state.errors.form}</FormMessage>}
      {liability && <input type="hidden" name="id" value={liability.id} />}
      <SelectField
        id="category"
        name="category"
        label="Type"
        description={info?.description}
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        error={state.errors?.category}
      >
        {LIABILITY_CATEGORY_INFO.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </SelectField>
      <TextField
        id="label"
        name="label"
        label="Name (optional)"
        placeholder={info?.example}
        defaultValue={liability?.label}
        maxLength={80}
        error={state.errors?.label}
      />
      <TextField
        id="amount"
        name="amount"
        label="Amount you owe"
        inputMode="decimal"
        defaultValue={liability?.amount}
        error={state.errors?.amount}
        required
      />
      <TextField
        id="monthlyInstalment"
        name="monthlyInstalment"
        label="Monthly repayment (optional)"
        description="Used to suggest the balance at your next annual review."
        inputMode="decimal"
        defaultValue={liability?.monthlyInstalment}
        error={state.errors?.monthlyInstalment}
      />
      <SelectField
        id="currency"
        name="currency"
        label="Currency"
        defaultValue={liability?.currency ?? defaultCurrency}
        error={state.errors?.currency}
      >
        {currencies.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </SelectField>
      <Button type="submit" disabled={pending}>
        {pending ? 'Saving…' : liability ? 'Save changes' : 'Add'}
      </Button>
    </form>
  );
}
