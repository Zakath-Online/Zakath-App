import type { Metadata } from 'next';
import { formatAmount } from '@/lib/amount';
import { ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { RecordTable } from '@/features/records/RecordTable';
import { requireProfile } from '@/server/profile';
import { listLiabilities } from '@/server/records';

export const metadata: Metadata = { title: 'What you owe' };

export default async function DebtsPage() {
  const { user } = await requireProfile();
  const liabilities = await listLiabilities(user.id);
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl">What you owe</h1>
        <ButtonLink href="/debts/new">Add a debt</ButtonLink>
      </div>
      <p className="max-w-prose text-muted">
        Loans, instalments and bills. At your annual review you confirm the new balances. Whether a
        debt is deducted comes from the methodology, not from this list.
      </p>
      {liabilities.length > 0 ? (
        <RecordTable
          basePath="/debts"
          rows={liabilities.map((l) => ({ ...l, value: formatAmount(l.amount, l.currency) }))}
        />
      ) : (
        <Card>
          <p className="text-muted">Nothing recorded yet.</p>
        </Card>
      )}
    </div>
  );
}
