import type { Metadata } from 'next';
import { Card } from '@/components/ui/Card';
import { listCurrencies } from '@/features/profile/profile';
import { LiabilityForm } from '@/features/records/LiabilityForm';
import { requireProfile } from '@/server/profile';

export const metadata: Metadata = { title: 'Add a debt' };

export default async function NewDebtPage() {
  const { profile } = await requireProfile();
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Card className="space-y-6">
        <h1 className="text-3xl">Add a debt</h1>
        <LiabilityForm
          currencies={listCurrencies().map((c) => c.code)}
          defaultCurrency={profile.baseCurrency}
        />
      </Card>
    </div>
  );
}
