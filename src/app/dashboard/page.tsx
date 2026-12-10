import type { Metadata } from 'next';
import Link from 'next/link';
import { PreviewNotice } from '@/components/common/PreviewNotice';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { startReview } from '@/features/years/actions';
import { reviewableHawlDate } from '@/features/years/review';
import { daysUntilHawl, formatAnchor, nextHawlDate, toHijri } from '@/lib/hijri';
import { requireProfile } from '@/server/profile';
import { listHoldings, listLiabilities } from '@/server/records';
import { listYears } from '@/server/years';

export const metadata: Metadata = { title: 'Dashboard' };

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' });

export default async function DashboardPage() {
  const { user, profile } = await requireProfile();
  const [holdings, liabilities, years] = await Promise.all([
    listHoldings(user.id),
    listLiabilities(user.id),
    listYears(user.id),
  ]);

  const anchor = { month: profile.hawlMonth, day: profile.hawlDay };
  const now = new Date();
  const days = daysUntilHawl(anchor, now);
  const reviewHijriYear = toHijri(reviewableHawlDate(anchor, now)).year;
  const reviewDone = years.some((y) => y.hijriYear === reviewHijriYear && y.status !== 'open');

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <h1 className="text-3xl">Your Zakat</h1>
      <PreviewNotice />
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-2">
          <h2 className="text-xl">Your Zakat year</h2>
          <p className="text-4xl font-semibold text-emerald-900">
            {days === 0 ? 'Today' : `${days} day${days === 1 ? '' : 's'}`}
          </p>
          <p className="text-muted">
            {formatAnchor(anchor)}, next on {dateFormat.format(nextHawlDate(anchor, now))}
          </p>
          {!reviewDone && (
            <form action={startReview}>
              <Button type="submit">Start your {reviewHijriYear} AH review</Button>
            </form>
          )}
        </Card>
        <Card className="space-y-3">
          <h2 className="text-xl">What you have recorded</h2>
          <ul className="space-y-1 text-muted">
            <li>
              <Link href="/assets" className="text-emerald-700 underline">
                {holdings.length} thing{holdings.length === 1 ? '' : 's'} you own
              </Link>
            </li>
            <li>
              <Link href="/debts" className="text-emerald-700 underline">
                {liabilities.length} debt{liabilities.length === 1 ? '' : 's'}
              </Link>
            </li>
          </ul>
          <ButtonLink href="/calculate" variant="secondary">
            Calculate now
          </ButtonLink>
        </Card>
      </div>
    </div>
  );
}
