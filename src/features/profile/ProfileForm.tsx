'use client';

import { useActionState, useState } from 'react';
import { inputClass } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { FormMessage } from '@/features/auth/FormMessage';
import { HIJRI_MONTHS, nextHawlDate } from '@/lib/hijri';
import type { ProfileFormState } from './actions';
import type { ProfileInput } from './profile';

type Option = { code: string; name: string };

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' });

function Select({
  id,
  label,
  error,
  children,
  ...props
}: React.ComponentProps<'select'> & { id: string; label: string; error?: string }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${inputClass} mt-1.5`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function ProfileForm({
  action,
  initial,
  countries,
  currencies,
  submitLabel,
}: {
  action: (state: ProfileFormState, form: FormData) => Promise<ProfileFormState>;
  initial?: ProfileInput;
  countries: Option[];
  currencies: Option[];
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [month, setMonth] = useState(initial?.hawlMonth ?? 9);
  const [day, setDay] = useState(initial?.hawlDay ?? 1);
  const next = nextHawlDate({ month, day }, new Date());

  return (
    <form action={formAction} className="space-y-6">
      {state.saved && <FormMessage tone="info">Saved.</FormMessage>}
      <Select
        id="country"
        name="country"
        label="Country you live in"
        defaultValue={initial?.country ?? ''}
        error={state.errors?.country}
        required
      >
        <option value="" disabled>
          Choose a country
        </option>
        {countries.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </Select>
      <Select
        id="baseCurrency"
        name="baseCurrency"
        label="Main currency"
        defaultValue={initial?.baseCurrency ?? ''}
        error={state.errors?.baseCurrency}
        required
      >
        <option value="" disabled>
          Choose a currency
        </option>
        {currencies.map((c) => (
          <option key={c.code} value={c.code}>
            {c.code}: {c.name}
          </option>
        ))}
      </Select>
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-ink">Your Zakat year date (Hijri)</legend>
        <p className="text-sm text-muted">
          The day each year when you work out your Zakat. If you are not sure of yours, ask a
          scholar you trust. You can change it later.
        </p>
        <div className="grid grid-cols-[6rem_1fr] gap-3">
          <Select
            id="hawlDay"
            name="hawlDay"
            label="Day"
            value={day}
            onChange={(e) => setDay(Number(e.target.value))}
          >
            {Array.from({ length: 30 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </Select>
          <Select
            id="hawlMonth"
            name="hawlMonth"
            label="Month"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            error={state.errors?.hawlMonth}
          >
            {HIJRI_MONTHS.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </Select>
        </div>
        <p className="text-sm text-muted" aria-live="polite">
          Next falls on <strong className="text-ink">{dateFormat.format(next)}</strong> in the Umm
          al-Qura calendar. Local moon sighting can move it by a day.
        </p>
      </fieldset>
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="remindersEnabled"
          defaultChecked={initial?.remindersEnabled ?? true}
          className="mt-0.5 size-5 accent-emerald-900"
        />
        <span>Email me 30, 7 and 1 day before my Zakat year date.</span>
      </label>
      <Button type="submit" disabled={pending}>
        {pending ? 'Saving…' : submitLabel}
      </Button>
    </form>
  );
}
