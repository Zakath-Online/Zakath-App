import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/common/AuthCard';
import { siteConfig } from '@/config/site';
import { GoogleButton } from '@/features/auth/GoogleButton';
import { SignUpForm } from '@/features/auth/SignUpForm';
import { isGoogleEnabled } from '@/server/auth';
import { getSession } from '@/server/session';

export const metadata: Metadata = { title: 'Create an account' };

export default async function SignUpPage() {
  if (await getSession()) redirect('/dashboard');
  return (
    <AuthCard
      title="Create an account"
      intro={
        <>
          We encrypt your financial records before storing them, and you can export or delete them
          at any time. Prefer not to store anything?{' '}
          <a href={`${siteConfig.websiteUrl}/calculator`} className="text-emerald-700 underline">
            Use the calculator without an account
          </a>
          .
        </>
      }
      footer={
        <>
          Already have an account?{' '}
          <Link href="/sign-in" className="text-emerald-700 underline">
            Sign in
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
      <SignUpForm />
      <p className="text-xs text-muted">
        By creating an account you agree to the{' '}
        <a href={siteConfig.links.terms} className="underline">
          terms
        </a>{' '}
        and{' '}
        <a href={siteConfig.links.privacy} className="underline">
          privacy policy
        </a>
        .
      </p>
    </AuthCard>
  );
}
