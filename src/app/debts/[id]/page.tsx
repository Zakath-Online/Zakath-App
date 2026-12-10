import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { listCurrencies } from '@/features/profile/profile';
import { removeLiability } from '@/features/records/actions';
import { LiabilityForm } from '@/features/records/LiabilityForm';
import { requireProfile } from '@/server/profile';
import { getLiability } from '@/server/records';

export const metadata: Metadata = { title: 'Edit' };

export default async function EditDebtPage({ params }: PageProps<'/debts/[id]'>) {
  const { user, profile } = await requireProfile();
  const liability = await getLiability(user.id, (await params).id);
  if (!liability) notFound();
  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <Card className="space-y-6">
        <h1 className="text-3xl">Edit</h1>
        <LiabilityForm
          liability={liability}
          currencies={listCurrencies().map((c) => c.code)}
          defaultCurrency={profile.baseCurrency}
        />
      </Card>
      <Card className="space-y-3">
        <h2 className="text-xl">Paid it off?</h2>
        <p className="text-sm text-muted">
          It leaves your list but stays in the records of past Zakat years.
        </p>
        <form action={removeLiability}>
          <input type="hidden" name="id" value={liability.id} />
          <Button type="submit" variant="secondary">
            Remove from my list
          </Button>
        </form>
      </Card>
    </div>
  );
}
