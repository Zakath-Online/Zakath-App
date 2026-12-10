import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { holdingValue, RecordTable } from '@/features/records/RecordTable';
import { requireProfile } from '@/server/profile';
import { listHoldings } from '@/server/records';

export const metadata: Metadata = { title: 'What you own' };

export default async function AssetsPage() {
  const { user } = await requireProfile();
  const holdings = await listHoldings(user.id);
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl">What you own</h1>
        <ButtonLink href="/assets/new">Add something you own</ButtonLink>
      </div>
      <p className="max-w-prose text-muted">
        Add each item once. At your annual review you confirm what has changed instead of starting
        again. Whether and how each type counts for Zakat comes from the methodology, not from this
        list.
      </p>
      {holdings.length > 0 ? (
        <RecordTable
          basePath="/assets"
          rows={holdings.map((h) => ({ ...h, value: holdingValue(h) }))}
        />
      ) : (
        <Card>
          <p className="text-muted">Nothing recorded yet.</p>
        </Card>
      )}
    </div>
  );
}
