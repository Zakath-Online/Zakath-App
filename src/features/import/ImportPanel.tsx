'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { Button } from '@/components/ui/Button';
import { FormMessage } from '@/features/auth/FormMessage';
import { authClient } from '@/features/auth/auth-client';
import { categoryLabel } from '@/features/records/categories';
import { formatAmount } from '@/lib/amount';
import { importRecords } from './actions';
import { decodeHandoff, parseHandoff, type ImportedRecords } from './handoff';

const STORAGE_KEY = 'zakath-handoff';

/** Reads the hand-off from the URL fragment (or, after signing in, from this tab's storage). */
function readHandoff(): unknown {
  const fromHash = window.location.hash.slice(1);
  if (fromHash) {
    const value = decodeHandoff(fromHash);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value ?? null));
    history.replaceState(null, '', window.location.pathname);
    return value;
  }
  const stored = sessionStorage.getItem(STORAGE_KEY);
  return stored ? (JSON.parse(stored) as unknown) : undefined;
}

export function ImportPanel({ currencies }: { currencies: string[] }) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const [records, setRecords] = useState<ImportedRecords | null>();
  const [error, setError] = useState<string>();
  const [saving, startSaving] = useTransition();

  useEffect(() => {
    const value = readHandoff();
    // Reading the fragment is only possible after mounting in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecords(value === undefined ? null : (parseHandoff(value, currencies) ?? null));
  }, [currencies]);

  if (records === undefined || isPending) return <p className="text-muted">Loading…</p>;
  if (records === null) {
    return (
      <p>
        There is nothing to import, or the link is incomplete. Go back to the calculator and try
        again, or{' '}
        <Link href="/assets/new" className="text-emerald-700 underline">
          add your items here
        </Link>
        .
      </p>
    );
  }

  const rows = [
    ...records.holdings.map((h) => ({ ...h, kind: 'Own' })),
    ...records.liabilities.map((l) => ({ ...l, kind: 'Owe' })),
  ];

  return (
    <div className="space-y-6">
      <ul className="divide-y divide-sand rounded-card border border-sand bg-white/70 text-sm">
        {rows.map((row, i) => (
          <li key={i} className="flex justify-between gap-4 px-4 py-3">
            <span>
              {row.label || categoryLabel(row.category)}
              <span className="block text-muted">
                {row.kind} · {categoryLabel(row.category)}
              </span>
            </span>
            <span className="tabular-nums">{formatAmount(row.amount, records.currency)}</span>
          </li>
        ))}
      </ul>
      {error && <FormMessage tone="error">{error}</FormMessage>}
      {session ? (
        <Button
          disabled={saving}
          onClick={() =>
            startSaving(async () => {
              const { ok } = await importRecords(
                JSON.stringify({
                  v: 1,
                  currency: records.currency,
                  assets: records.holdings,
                  liabilities: records.liabilities,
                }),
              );
              if (!ok) {
                setError('These figures could not be saved. Please try again.');
                return;
              }
              sessionStorage.removeItem(STORAGE_KEY);
              router.push('/assets');
              router.refresh();
            })
          }
        >
          {saving
            ? 'Saving…'
            : `Save ${rows.length} item${rows.length === 1 ? '' : 's'} to my account`}
        </Button>
      ) : (
        <p>
          <Link href="/sign-up?next=/import" className="text-emerald-700 underline">
            Create an account
          </Link>{' '}
          or{' '}
          <Link href="/sign-in?next=/import" className="text-emerald-700 underline">
            sign in
          </Link>{' '}
          to save these. They stay in this browser tab until you do.
        </p>
      )}
    </div>
  );
}
