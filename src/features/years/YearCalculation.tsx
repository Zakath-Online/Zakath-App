'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { CalculatePanel } from '@/features/calculation/CalculatePanel';
import { FormMessage } from '@/features/auth/FormMessage';
import type { Holding, Liability } from '@/features/records/records';
import { Button } from '@/components/ui/Button';
import { saveYearCalculation } from './actions';

/** Runs the engine on the year's confirmed values and lets the user keep the result. */
export function YearCalculation({
  yearId,
  baseCurrency,
  assessmentDate,
  holdings,
  liabilities,
}: {
  yearId: string;
  baseCurrency: string;
  assessmentDate: string;
  holdings: Holding[];
  liabilities: Liability[];
}) {
  const router = useRouter();
  const [latest, setLatest] = useState<string>();
  const [message, setMessage] = useState<{ tone: 'info' | 'error'; text: string }>();
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <CalculatePanel
        baseCurrency={baseCurrency}
        assessmentDate={assessmentDate}
        holdings={holdings}
        liabilities={liabilities}
        onCalculated={(outcome, prices) => {
          setMessage(undefined);
          setLatest(JSON.stringify({ ...outcome, prices }));
        }}
      />
      {latest && (
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const { ok } = await saveYearCalculation(yearId, latest);
              setMessage(
                ok
                  ? { tone: 'info', text: 'Saved to this Zakat year.' }
                  : { tone: 'error', text: 'Could not save this result. Please try again.' },
              );
              if (ok) router.refresh();
            })
          }
        >
          Save this result to the year
        </Button>
      )}
      {message && <FormMessage tone={message.tone}>{message.text}</FormMessage>}
    </div>
  );
}
