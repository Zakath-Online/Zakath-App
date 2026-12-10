import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { completeOnboarding } from '@/features/profile/actions';
import { listCountries, listCurrencies } from '@/features/profile/profile';
import { ProfileForm } from '@/features/profile/ProfileForm';
import { getProfile } from '@/server/profile';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Set up your account' };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (await getProfile(user.id)) redirect('/dashboard');
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <Card className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-3xl">Assalamu alaykum, {user.name.split(' ')[0]}</h1>
          <p className="text-muted">A few details, and your account is ready.</p>
        </div>
        <ProfileForm
          action={completeOnboarding}
          countries={listCountries()}
          currencies={listCurrencies()}
          submitLabel="Continue"
        />
      </Card>
    </div>
  );
}
