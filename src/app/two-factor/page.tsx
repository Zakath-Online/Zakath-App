import type { Metadata } from 'next';
import { AuthCard } from '@/components/common/AuthCard';
import { TwoFactorForm } from '@/features/auth/TwoFactorForm';

export const metadata: Metadata = { title: 'Enter your code' };

export default function TwoFactorPage() {
  return (
    <AuthCard title="Enter your code" intro="Your account has two-step sign-in turned on.">
      <TwoFactorForm />
    </AuthCard>
  );
}
