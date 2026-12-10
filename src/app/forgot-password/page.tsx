import type { Metadata } from 'next';
import { AuthCard } from '@/components/common/AuthCard';
import { ForgotPasswordForm } from '@/features/auth/ForgotPasswordForm';

export const metadata: Metadata = { title: 'Reset your password' };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Reset your password" intro="We will email you a link to choose a new one.">
      <ForgotPasswordForm />
    </AuthCard>
  );
}
