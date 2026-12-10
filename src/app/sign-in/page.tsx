import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/common/AuthCard';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { FormMessage } from '@/features/auth/FormMessage';
import { SignInForm } from '@/features/auth/SignInForm';
import { isGoogleEnabled } from '@/server/firebase';
import { safeNextPath } from '@/lib/safe-redirect';
import { getSession } from '@/server/session';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const params = await searchParams;
  const next = safeNextPath(params.next, '/dashboard');
  if (await getSession()) redirect(next);
  return (
    <AuthCard
      title="Sign in"
      intro="Your records carry over from one Zakat year to the next."
      footer={
        <>
          New here?{' '}
          <Link
            href={`/sign-up?next=${encodeURIComponent(next)}`}
            className="text-emerald-700 underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      {params.error === 'google' && (
        <FormMessage tone="error">Google sign-in did not complete. Please try again.</FormMessage>
      )}
      {params.deleted === '1' && (
        <FormMessage tone="info">Your account and all its data have been deleted.</FormMessage>
      )}
      {(await isGoogleEnabled()) && (
        <>
          <GoogleButton next={next} />
          <p className="text-center text-sm text-muted">or with your email</p>
        </>
      )}
      <SignInForm next={next} />
    </AuthCard>
  );
}
