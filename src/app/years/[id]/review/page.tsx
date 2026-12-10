import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { formatRecordValue, ReviewForm, type ReviewItem } from '@/features/years/ReviewForm';
import { suggestBalance } from '@/features/years/review';
import { formatAmount } from '@/lib/amount';
import { requireProfile } from '@/server/profile';
import { listHoldings, listLiabilities } from '@/server/records';
import { getYear } from '@/server/years';

export const metadata: Metadata = { title: 'Annual review' };

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export default async function ReviewPage({ params }: PageProps<'/years/[id]/review'>) {
  const { user } = await requireProfile();
  const year = await getYear(user.id, (await params).id);
  if (!year) notFound();
  const hawlDate = new Date(year.hawlDate);
  const [holdings, liabilities] = await Promise.all([
    listHoldings(user.id),
    listLiabilities(user.id),
  ]);

  const holdingItems: ReviewItem[] = holdings.map((h) => {
    const unit = h.kind === 'weight' ? 'g' : h.currency;
    const value = (h.kind === 'weight' ? h.grams : h.amount) ?? '0';
    return {
      id: h.id,
      recordType: 'holding',
      category: h.category,
      label: h.label,
      current: formatRecordValue(value, unit),
      unit,
      suggested: value,
      ...(h.kind === 'weight' ? { hint: 'Its value is worked out from the day’s price.' } : {}),
    };
  });
  const liabilityItems: ReviewItem[] = liabilities.map((l) => {
    const suggested = suggestBalance(l, hawlDate);
    return {
      id: l.id,
      recordType: 'liability',
      category: l.category,
      label: l.label,
      current: formatRecordValue(l.amount, l.currency),
      unit: l.currency,
      suggested,
      ...(l.monthlyInstalment && suggested !== l.amount
        ? {
            hint: `Suggested from your monthly repayment of ${formatAmount(l.monthlyInstalment, l.currency)}. Please check it.`,
          }
        : {}),
    };
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div className="space-y-2">
        <h1 className="text-3xl">Annual review, {year.hijriYear} AH</h1>
        <p className="text-muted">
          For your Zakat year date, {dateFormat.format(hawlDate)}. Go through each item and say
          whether it has changed since you last recorded it.
        </p>
      </div>
      <Card>
        <ReviewForm yearId={year.id} holdings={holdingItems} liabilities={liabilityItems} />
      </Card>
    </div>
  );
}
