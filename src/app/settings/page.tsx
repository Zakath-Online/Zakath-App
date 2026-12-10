import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { updateProfile } from '@/features/profile/actions';
import { listCountries, listCurrencies } from '@/features/profile/profile';
import { ProfileForm } from '@/features/profile/ProfileForm';
import { getProfile } from '@/server/profile';
import { requireUser } from '@/server/session';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await getProfile(user.id);
  if (!profile) redirect('/onboarding');
  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 py-10">
      <h1 className="text-3xl">Settings</h1>
      <Card className="space-y-4">
        <h2 className="text-xl">Account</h2>
        <p className="text-muted">
          Signed in as <strong className="text-ink">{user.email}</strong>
        </p>
      </Card>
      <Card className="space-y-4">
        <h2 className="text-xl">Preferences</h2>
        <ProfileForm
          action={updateProfile}
          initial={profile}
          countries={listCountries()}
          currencies={listCurrencies()}
          submitLabel="Save changes"
        />
      </Card>
    </div>
  );
}
