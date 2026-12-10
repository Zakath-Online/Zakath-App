import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthCard } from '@/components/common/AuthCard';
import { ResetPasswordForm } from '@/features/auth/ResetPasswordForm';

export const metadata: Metadata = { title: 'Choose a new password' };

export default async function ResetPasswordPage({ searchParams }: PageProps<'/reset-password'>) {
  const { token } = await searchParams;
  return (
    <AuthCard title="Choose a new password">
      {typeof token === 'string' && token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p>
          This link has expired or is not valid.{' '}
          <Link href="/forgot-password" className="text-emerald-700 underline">
            Ask for a new one
          </Link>
          .
        </p>
      )}
    </AuthCard>
  );
}
