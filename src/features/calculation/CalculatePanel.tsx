'use client';

import {
  REGISTERED_METHODOLOGIES,
  calculateZakat,
  findMethodology,
  summariseBreakdown,
  type CalculationResult,
  type CategorySummary,
} from '@zakath-online/engine';
import { useState } from 'react';
import { SelectField } from '@/components/forms/SelectField';
import { TextField } from '@/components/forms/TextField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { Holding, Liability } from '@/features/records/records';
import { normalizeAmount } from '@/lib/amount';
import { CalculationResultView } from './CalculationResultView';
import {
  foreignCurrencies,
  needsMetalPrice,
  toEngineInput,
  type HawlAnswer,
} from './to-engine-input';

export interface CalculationOutcome {
  result: CalculationResult;
  summaries: CategorySummary[];
}

/**
 * Runs Zakath-Engine in the browser. Prices are typed by the user until a live provider is
 * integrated; nisab needs a gold or silver price even when no metal is held.
 */
export function CalculatePanel({
  baseCurrency,
  holdings,
  liabilities,
  defaultHawl = 'unsure',
  assessmentDate,
  onCalculated,
}: {
  baseCurrency: string;
  holdings: Holding[];
  liabilities: Liability[];
  defaultHawl?: HawlAnswer;
  assessmentDate: string;
  onCalculated?: (outcome: CalculationOutcome, prices: Record<string, string>) => void;
}) {
  const [outcome, setOutcome] = useState<CalculationOutcome>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const currencies = foreignCurrencies(baseCurrency, holdings, liabilities);
  const methodologies = REGISTERED_METHODOLOGIES;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? '').trim();
    const nextErrors: Record<string, string> = {};
    const price = (name: string) => {
      const raw = read(name);
      if (!raw) return undefined;
      const value = normalizeAmount(raw, 6);
      if (!value) nextErrors[name] = 'Enter a positive number.';
      return value;
    };

    const goldPerGram = price('goldPerGram');
    const silverPerGram = price('silverPerGram');
    const rates: Record<string, string> = {};
    for (const c of currencies) {
      const rate = price(`rate-${c}`);
      if (rate) rates[c] = rate;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const input = toEngineInput({
      assessmentDate,
      baseCurrency,
      holdings,
      liabilities,
      prices: {
        ...(goldPerGram ? { goldPerGram } : {}),
        ...(silverPerGram ? { silverPerGram } : {}),
        rates,
      },
      hawl: (read('hawl') as HawlAnswer) || 'unsure',
      now: new Date(),
    });
    const methodologyId = read('methodology');
    const methodology = methodologyId ? (findMethodology(methodologyId) ?? null) : null;
    const result = calculateZakat(input, methodology);
    const next = { result, summaries: summariseBreakdown(result.breakdown) };
    setOutcome(next);
    onCalculated?.(next, {
      ...(goldPerGram ? { goldPerGram } : {}),
      ...(silverPerGram ? { silverPerGram } : {}),
      ...rates,
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <SelectField id="methodology" name="methodology" label="Methodology" defaultValue="">
            <option value="">
              {methodologies.length === 0
                ? 'None has completed review yet'
                : 'Choose a methodology'}
            </option>
            {methodologies.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title} (v{m.version}, {m.status.replace('_', ' ')})
              </option>
            ))}
          </SelectField>
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium text-ink">Today&apos;s prices</legend>
            <p className="text-sm text-muted">
              Enter today&apos;s prices in {baseCurrency}. A gold or silver price is also used for
              the nisab threshold.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="goldPerGram"
                name="goldPerGram"
                label={`Gold, per gram${needsMetalPrice(holdings, 'gold') ? ' (needed)' : ''}`}
                inputMode="decimal"
                error={errors.goldPerGram}
              />
              <TextField
                id="silverPerGram"
                name="silverPerGram"
                label={`Silver, per gram${needsMetalPrice(holdings, 'silver') ? ' (needed)' : ''}`}
                inputMode="decimal"
                error={errors.silverPerGram}
              />
              {currencies.map((c) => (
                <TextField
                  key={c}
                  id={`rate-${c}`}
                  name={`rate-${c}`}
                  label={`1 ${c} in ${baseCurrency}`}
                  inputMode="decimal"
                  error={errors[`rate-${c}`]}
                />
              ))}
            </div>
          </fieldset>
          <SelectField
            id="hawl"
            name="hawl"
            label="Has a full Zakat year passed since your wealth reached nisab?"
            defaultValue={defaultHawl}
          >
            <option value="yes">Yes</option>
            <option value="no">No</option>
            <option value="unsure">Not sure</option>
          </SelectField>
          <Button type="submit">Calculate</Button>
        </form>
      </Card>
      {outcome && (
        <Card>
          <CalculationResultView result={outcome.result} summaries={outcome.summaries} />
        </Card>
      )}
    </div>
  );
}
