import type { Metadata } from 'next';
import { Card } from '@/components/ui/Card';
import { updateProfile } from '@/features/profile/actions';
import { listCountries, listCurrencies } from '@/features/profile/profile';
import { ProfileForm } from '@/features/profile/ProfileForm';
import { DeleteAccount } from '@/features/auth/DeleteAccount';
import { TwoFactorSettings } from '@/features/auth/TwoFactorSettings';
import { requireProfile } from '@/server/profile';
import { isTwoFactorEnabled } from '@/server/two-factor';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const { user, profile } = await requireProfile();
  const needsPassword = user.providers.includes('password');
  const twoFactorEnabled = await isTwoFactorEnabled(user.id);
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
      <Card className="space-y-4">
        <h2 className="text-xl">Two-step sign-in</h2>
        <TwoFactorSettings enabled={twoFactorEnabled} />
      </Card>
      <Card className="space-y-4">
        <h2 className="text-xl">Your data</h2>
        <p className="text-muted">
          Download everything we store for you: your profile, what you own and owe, every Zakat year
          and your payments.
        </p>
        <a href="/api/export" className="inline-block text-emerald-700 underline" download>
          Download all my data (JSON)
        </a>
      </Card>
      <Card className="space-y-4 border-danger/40">
        <h2 className="text-xl">Delete your account</h2>
        <DeleteAccount needsPassword={needsPassword} />
      </Card>
    </div>
  );
}
