import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/common/AuthCard';
import { TwoFactorForm } from '@/features/auth/TwoFactorForm';
import { safeNextPath } from '@/lib/safe-redirect';
import { getPendingTwoFactor } from '@/server/session';

export const metadata: Metadata = { title: 'Enter your code' };

export default async function TwoFactorPage({ searchParams }: PageProps<'/two-factor'>) {
  const next = safeNextPath((await searchParams).next, '/dashboard');
  if (!(await getPendingTwoFactor())) redirect('/sign-in');
  return (
    <AuthCard title="Enter your code" intro="Your account has two-step sign-in turned on.">
      <TwoFactorForm next={next} />
    </AuthCard>
  );
}
