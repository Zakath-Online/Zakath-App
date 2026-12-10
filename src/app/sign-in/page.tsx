import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/common/AuthCard';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { SignInForm } from '@/features/auth/SignInForm';
import { isGoogleEnabled } from '@/server/auth';
import { getSession } from '@/server/session';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage() {
  if (await getSession()) redirect('/dashboard');
  return (
    <AuthCard
      title="Sign in"
      intro="Your records carry over from one Zakat year to the next."
      footer={
        <>
          New here?{' '}
          <Link href="/sign-up" className="text-emerald-700 underline">
            Create an account
          </Link>
        </>
      }
    >
      {(await isGoogleEnabled()) && (
        <>
          <GoogleButton />
          <p className="text-center text-sm text-muted">or with your email</p>
        </>
      )}
      <SignInForm />
    </AuthCard>
  );
}
