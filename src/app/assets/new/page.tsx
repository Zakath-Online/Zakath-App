import type { Metadata } from 'next';
import { Card } from '@/components/ui/Card';
import { listCurrencies } from '@/features/profile/profile';
import { HoldingForm } from '@/features/records/HoldingForm';
import { requireProfile } from '@/server/profile';

export const metadata: Metadata = { title: 'Add something you own' };

export default async function NewAssetPage() {
  const { profile } = await requireProfile();
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Card className="space-y-6">
        <h1 className="text-3xl">Add something you own</h1>
        <HoldingForm
          currencies={listCurrencies().map((c) => c.code)}
          defaultCurrency={profile.baseCurrency}
        />
      </Card>
    </div>
  );
}
