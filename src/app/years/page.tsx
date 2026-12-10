import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { startReview } from '@/features/years/actions';
import { REVIEW_WINDOW_DAYS } from '@/features/years/review';
import { daysUntilHawl, formatAnchor } from '@/lib/hijri';
import { requireProfile } from '@/server/profile';
import { listYears } from '@/server/years';

export const metadata: Metadata = { title: 'Zakat years' };

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
const STATUS = { open: 'Review not finished', reviewed: 'Reviewed', calculated: 'Calculated' };

export default async function YearsPage() {
  const { user, profile } = await requireProfile();
  const years = await listYears(user.id);
  const anchor = { month: profile.hawlMonth, day: profile.hawlDay };
  const days = daysUntilHawl(anchor, new Date());
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <h1 className="text-3xl">Zakat years</h1>
      <Card className="space-y-3">
        <h2 className="text-xl">Annual review</h2>
        <p className="text-muted">
          Your Zakat year date is {formatAnchor(anchor)}
          {days > REVIEW_WINDOW_DAYS
            ? `, ${days} days away. The review opens ${REVIEW_WINDOW_DAYS} days before. You can still review a year that has passed.`
            : days === 0
              ? ', today.'
              : `, in ${days} days.`}
        </p>
        <form action={startReview}>
          <Button type="submit">Start or continue the review</Button>
        </form>
      </Card>
      {years.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-xl">History</h2>
          <ul className="divide-y divide-sand">
            {years.map((y) => (
              <li key={y.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link
                  href={y.status === 'open' ? `/years/${y.id}/review` : `/years/${y.id}`}
                  className="font-medium text-emerald-700 underline"
                >
                  {y.hijriYear} AH
                </Link>
                <span className="text-sm text-muted">
                  {dateFormat.format(new Date(y.hawlDate))} · {STATUS[y.status]}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
