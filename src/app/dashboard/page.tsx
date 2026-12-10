import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PreviewNotice } from '@/components/common/PreviewNotice';
import { Card } from '@/components/ui/Card';
import { daysUntilHawl, formatAnchor, nextHawlDate } from '@/lib/hijri';
import { getProfile } from '@/server/profile';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Dashboard' };

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' });

export default async function DashboardPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile) redirect('/onboarding');

  const anchor = { month: profile.hawlMonth, day: profile.hawlDay };
  const now = new Date();
  const days = daysUntilHawl(anchor, now);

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
        </Card>
        <Card className="space-y-2">
          <h2 className="text-xl">What you own and owe</h2>
          <p className="text-muted">
            Coming next: add your savings, gold, investments and loans once, and review them each
            year instead of starting again.
          </p>
        </Card>
      </div>
    </div>
  );
}
