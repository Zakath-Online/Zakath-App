import type { Metadata } from 'next';
import { PreviewNotice } from '@/components/common/PreviewNotice';
import { CalculatePanel } from '@/features/calculation/CalculatePanel';
import { requireProfile } from '@/server/profile';
import { listHoldings, listLiabilities } from '@/server/records';

export const metadata: Metadata = { title: 'Calculate' };

export default async function CalculatePage() {
  const { user, profile } = await requireProfile();
  const [holdings, liabilities] = await Promise.all([
    listHoldings(user.id),
    listLiabilities(user.id),
  ]);
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <h1 className="text-3xl">Calculate</h1>
      <PreviewNotice />
      <p className="text-muted">
        The calculation runs in your browser with Zakath-Engine, using the {holdings.length} things
        you own and {liabilities.length} debts on your lists.
      </p>
      <CalculatePanel
        baseCurrency={profile.baseCurrency}
        holdings={holdings}
        liabilities={liabilities}
        assessmentDate={new Date().toISOString().slice(0, 10)}
      />
    </div>
  );
}
