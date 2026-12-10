'use client';

import { useActionState, useState } from 'react';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { FormMessage } from '@/features/auth/FormMessage';
import { saveHolding } from './actions';
import { ASSET_CATEGORY_INFO } from './categories';
import type { Holding } from './records';

export function HoldingForm({
  holding,
  currencies,
  defaultCurrency,
}: {
  holding?: Holding;
  currencies: string[];
  defaultCurrency: string;
}) {
  const [state, action, pending] = useActionState(saveHolding, {});
  const [category, setCategory] = useState<string>(holding?.category ?? 'cash_and_savings');
  const [kind, setKind] = useState<'value' | 'weight'>(holding?.kind ?? 'value');
  const isMetal = category === 'gold' || category === 'silver';
  const byWeight = isMetal && kind === 'weight';
  const info = ASSET_CATEGORY_INFO.find((c) => c.id === category);

  return (
    <form action={action} className="space-y-5">
      {state.errors?.form && <FormMessage tone="error">{state.errors.form}</FormMessage>}
      {holding && <input type="hidden" name="id" value={holding.id} />}
      <SelectField
        id="category"
        name="category"
        label="Type"
        description={info?.description}
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        error={state.errors?.category}
      >
        {ASSET_CATEGORY_INFO.map((c) => (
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
        defaultValue={holding?.label}
        maxLength={80}
        error={state.errors?.label}
      />
      {isMetal && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-ink">Record it by</legend>
          <div className="flex gap-6 text-sm">
            {(['weight', 'value'] as const).map((k) => (
              <label key={k} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="kind"
                  value={k}
                  checked={kind === k}
                  onChange={() => setKind(k)}
                  className="size-4 accent-emerald-900"
                />
                {k === 'weight' ? 'Weight in grams' : 'Current value'}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {byWeight ? (
        <TextField
          id="grams"
          name="grams"
          label="Weight (grams)"
          description="It is valued at the day's price when you calculate."
          inputMode="decimal"
          defaultValue={holding?.grams}
          error={state.errors?.grams}
          required
        />
      ) : (
        <TextField
          id="amount"
          name="amount"
          label="Value"
          inputMode="decimal"
          defaultValue={holding?.amount}
          error={state.errors?.amount}
          required
        />
      )}
      <SelectField
        id="currency"
        name="currency"
        label={byWeight ? 'Currency to value it in' : 'Currency'}
        defaultValue={holding?.currency ?? defaultCurrency}
        error={state.errors?.currency}
      >
        {currencies.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </SelectField>
      <Button type="submit" disabled={pending}>
        {pending ? 'Saving…' : holding ? 'Save changes' : 'Add'}
      </Button>
    </form>
  );
}
