import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/common/AuthCard';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { PasskeySignIn } from '@/features/auth/PasskeySignIn';
import { SignInForm } from '@/features/auth/SignInForm';
import { isGoogleEnabled } from '@/server/auth';
import { safeNextPath } from '@/lib/safe-redirect';
import { getSession } from '@/server/session';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const next = safeNextPath((await searchParams).next, '/dashboard');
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
      {(await isGoogleEnabled()) && (
        <>
          <GoogleButton next={next} />
          <p className="text-center text-sm text-muted">or with your email</p>
        </>
      )}
      <SignInForm next={next} />
      <PasskeySignIn next={next} />
    </AuthCard>
  );
}
