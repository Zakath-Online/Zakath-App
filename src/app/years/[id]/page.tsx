import type { CalculationResult, CategorySummary } from '@zakath-online/engine';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { PreviewNotice } from '@/components/common/PreviewNotice';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CalculationResultView } from '@/features/calculation/CalculationResultView';
import { categoryLabel } from '@/features/records/categories';
import type { Holding, Liability } from '@/features/records/records';
import { removePayment } from '@/features/years/actions';
import { PaymentForm } from '@/features/years/PaymentForm';
import { toIsoDate } from '@/features/years/review';
import { compareYears } from '@/features/years/snapshot';
import { YearCalculation } from '@/features/years/YearCalculation';
import type { AssetCategory, LiabilityCategory } from '@zakath-online/engine';
import {
  compareAmounts,
  formatAmount,
  formatRecordValue,
  subtractAmounts,
  sumAmounts,
} from '@/lib/amount';
import { requireProfile } from '@/server/profile';
import {
  getPreviousYear,
  getSnapshot,
  getYear,
  listPayments,
  readCalculation,
} from '@/server/years';

export const metadata: Metadata = { title: 'Zakat year' };

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export default async function YearPage({ params }: PageProps<'/years/[id]'>) {
  const { user } = await requireProfile();
  const year = await getYear(user.id, (await params).id);
  if (!year) notFound();
  if (year.status === 'open') redirect(`/years/${year.id}/review`);

  const previous = await getPreviousYear(user.id, year);
  const [snapshot, previousSnapshot, saved, payments] = await Promise.all([
    getSnapshot(user.id, year.id),
    previous ? getSnapshot(user.id, previous.id) : Promise.resolve([]),
    readCalculation(user.id, year),
    listPayments(user.id, year.id),
  ]);
  const comparison = compareYears(snapshot, previous?.status === 'open' ? [] : previousSnapshot);

  const kept = snapshot.filter((s) => s.change !== 'removed');
  const updatedAt = new Date(year.hawlDate);
  const holdings: Holding[] = kept
    .filter((s) => s.recordType === 'holding')
    .map((s) => ({
      id: s.recordId,
      category: s.category as AssetCategory,
      kind: s.kind ?? 'value',
      currency: s.currency,
      label: s.label,
      ...(s.amount ? { amount: s.amount } : {}),
      ...(s.grams ? { grams: s.grams } : {}),
      updatedAt,
    }));
  const liabilities: Liability[] = kept
    .filter((s) => s.recordType === 'liability')
    .map((s) => ({
      id: s.recordId,
      category: s.category as LiabilityCategory,
      currency: s.currency,
      label: s.label,
      amount: s.amount ?? '0',
      updatedAt,
    }));

  const result = saved?.result as CalculationResult | undefined;
  const due = result?.status === 'computed' ? result.totals.zakatDue : undefined;
  const paid = sumAmounts(payments.map((p) => p.amount));
  const remaining = due ? subtractAmounts(due, paid) : undefined;

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-3xl">Zakat year {year.hijriYear} AH</h1>
        <p className="text-muted">
          Zakat year date {dateFormat.format(new Date(year.hawlDate))}.{' '}
          <Link href={`/years/${year.id}/review`} className="text-emerald-700 underline">
            Change your review answers
          </Link>{' '}
          ·{' '}
          <a href={`/years/${year.id}/export`} className="text-emerald-700 underline" download>
            Download as CSV
          </a>
        </p>
      </div>
      <PreviewNotice />

      <Card className="space-y-4">
        <h2 className="text-2xl">Confirmed at the review</h2>
        {comparison.length === 0 ? (
          <p className="text-muted">Nothing was recorded for this year.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-sand text-muted">
                <tr>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Item
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    {previous ? `${previous.hijriYear} AH` : 'Last year'}
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    {year.hijriYear} AH
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((row) => (
                  <tr key={row.recordId} className="border-b border-sand last:border-0">
                    <td className="py-2 pr-4">
                      {row.label || categoryLabel(row.category)}
                      <span className="block text-muted">
                        {row.recordType === 'liability' ? 'Owed · ' : ''}
                        {categoryLabel(row.category)}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-muted">
                      {row.previous ? formatRecordValue(row.previous, row.unit) : '–'}
                    </td>
                    <td className="py-2 text-right tabular-nums">
                      {row.current ? formatRecordValue(row.current, row.unit) : 'Removed'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {result && (
        <Card className="space-y-2">
          <p className="text-sm text-muted">
            Saved {year.calculatedAt ? dateFormat.format(year.calculatedAt) : ''}
          </p>
          <CalculationResultView
            result={result}
            summaries={(saved?.summaries ?? []) as CategorySummary[]}
          />
        </Card>
      )}

      <section className="space-y-4">
        <h2 className="text-2xl">{result ? 'Calculate again' : 'Calculate'}</h2>
        <YearCalculation
          yearId={year.id}
          baseCurrency={year.baseCurrency}
          assessmentDate={year.hawlDate}
          holdings={holdings}
          liabilities={liabilities}
        />
      </section>

      <Card className="space-y-4">
        <h2 className="text-2xl">Payments</h2>
        <dl className="grid gap-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-muted">Due</dt>
            <dd className="text-lg tabular-nums">
              {due ? formatAmount(due, year.baseCurrency) : 'Not calculated'}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Paid</dt>
            <dd className="text-lg tabular-nums">{formatAmount(paid, year.baseCurrency)}</dd>
          </div>
          {remaining && (
            <div>
              <dt className="text-muted">
                {compareAmounts(remaining, '0') < 0 ? 'Paid in advance' : 'Remaining'}
              </dt>
              <dd className="text-lg tabular-nums">
                {formatAmount(remaining.replace('-', ''), year.baseCurrency)}
              </dd>
            </div>
          )}
        </dl>
        {payments.length > 0 && (
          <ul className="divide-y divide-sand text-sm">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  {dateFormat.format(new Date(p.paidOn))}
                  {p.note && <span className="text-muted"> · {p.note}</span>}
                </span>
                <span className="flex items-center gap-3">
                  <span className="tabular-nums">{formatAmount(p.amount, p.currency)}</span>
                  <form action={removePayment}>
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="yearId" value={year.id} />
                    <Button type="submit" variant="ghost" className="min-h-0 px-2 py-1">
                      Delete
                      <span className="sr-only">
                        {' '}
                        payment of {formatAmount(p.amount, p.currency)}
                      </span>
                    </Button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        )}
        <PaymentForm yearId={year.id} currency={year.baseCurrency} today={toIsoDate(new Date())} />
      </Card>
    </div>
  );
}
